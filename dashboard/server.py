#!/usr/bin/env python3
import json
import os
import re
import secrets
import shlex
import shutil
import signal
import socket
import subprocess
import sys
import threading
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
STATE = HERE / "state"
PORT = int(os.environ.get("DASHBOARD_PORT", "8700"))
TOKEN = secrets.token_urlsafe(24)
SECRET_ENV = re.compile(r"(_KEY|_TOKEN|_SECRET)$")
ENV_NAME = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")
ANSI = re.compile(r"\x1b\[[0-9;?]*[ -/]*[@-~]|\x1b\][^\x07]*\x07|\r(?!\n)")
EDITABLE_SUFFIXES = {".md", ".json", ".sh", ".yml", ".yaml", ".toml", ".txt", ".py", ".js", ".mjs", ".ts", ".tsx"}
OPENABLE_SUFFIXES = {
    ".mp4", ".mov", ".webm", ".mp3", ".wav", ".m4a", ".aiff", ".png", ".jpg", ".jpeg", ".gif", ".svg",
    ".pdf", ".txt", ".md", ".json", ".srt", ".vtt", ".csv", ".tsv", ".log", ".dxf",
}

IMAGE_TYPES = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif"}

jobs = {}
jobs_lock = threading.Lock()
checks_lock = threading.Lock()
sizes = {}


class Refused(Exception):
    def __init__(self, message, code=400):
        super().__init__(message)
        self.code = code


def read_json(path, default):
    try:
        return json.loads(path.read_text())
    except (OSError, ValueError):
        return default


def folders():
    found = {}
    for entry in sorted(ROOT.iterdir()):
        if entry == HERE or entry.name.startswith(".") or entry.is_symlink() or not entry.is_dir():
            continue
        if (entry / "experiment.json").is_file() or any((c / ".git").exists() for c in entry.iterdir() if c.is_dir()):
            found[entry.name] = entry
    return found


def folder_of(name):
    folder = folders().get(name)
    if folder is None:
        raise Refused("No such experiment", 404)
    return folder


def manifest_of(folder):
    path = folder / "experiment.json"
    if not path.is_file():
        return None, None
    try:
        data = json.loads(path.read_text())
        if not isinstance(data, dict):
            raise ValueError("not a JSON object")
        return data, None
    except (OSError, ValueError) as error:
        return None, f"experiment.json cannot be read: {error}"


def clone_of(folder, manifest):
    names = [manifest.get("clone")] if manifest else []
    names += [c.name for c in sorted(folder.iterdir()) if c.is_dir() and (c / ".git").exists()]
    for name in names:
        if name and (folder / name / ".git").exists():
            return folder / name
    return None


def action_of(folder, action_id):
    manifest, _ = manifest_of(folder)
    for action in (manifest or {}).get("actions", []):
        if action.get("id") == action_id:
            return action
    raise Refused("No such action", 404)


def clean_env():
    return {k: v for k, v in os.environ.items() if not SECRET_ENV.search(k)}


def saved_keys(folder):
    keys = {}
    try:
        for line in (folder / ".env").read_text().splitlines():
            name, found, value = line.partition("=")
            if found and ENV_NAME.match(name):
                keys[name] = value
    except OSError:
        pass
    return keys


def save_key(folder, name, value):
    manifest, _ = manifest_of(folder)
    allowed = {k.get("env") for k in (manifest or {}).get("keys", [])}
    if name not in allowed or not ENV_NAME.match(name or ""):
        raise Refused("This experiment does not ask for that key")
    value = value.strip()
    if "\n" in value or "'" in value:
        raise Refused("A key cannot contain quotes or line breaks")
    path = folder / ".env"
    # Other lines are kept verbatim because some apps write their own settings into the same file.
    lines = path.read_text().splitlines() if path.is_file() else []
    lines = [line for line in lines if line.partition("=")[0] != name]
    if value:
        lines.append(f"{name}='{value}'")
    handle = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(handle, "w") as out:
        out.writelines(f"{line}\n" for line in lines)
    os.chmod(path, 0o600)


def log_path(name, action_id):
    safe = re.sub(r"[^A-Za-z0-9_.-]", "_", f"{name}--{action_id}")
    return STATE / "logs" / f"{safe}.log"


def tail(path, limit=30000):
    try:
        with open(path, "rb") as handle:
            handle.seek(0, os.SEEK_END)
            handle.seek(max(0, handle.tell() - limit))
            return ANSI.sub("", handle.read().decode("utf-8", "replace"))
    except OSError:
        return ""


def group_alive(pid):
    try:
        os.killpg(pid, 0)
        return True
    except (ProcessLookupError, PermissionError):
        return False


def port_open(url):
    parts = urlsplit(url or "")
    if not parts.port:
        return False
    try:
        with socket.create_connection((parts.hostname or "127.0.0.1", parts.port), timeout=0.3):
            return True
    except OSError:
        return False


def job_view(job):
    process = job["process"]
    code = process.poll()
    running = code is None or (job["kind"] == "service" and group_alive(process.pid))
    view = {
        "running": running,
        "exit": code,
        "kind": job["kind"],
        "started": job["started"],
        "seconds": int((job.get("ended") or time.time()) - job["started"]),
        "timed_out": job.get("timed_out", False),
        "stopped": job.get("stopped", False),
    }
    if not running:
        job.setdefault("ended", time.time())
    if job["kind"] == "service":
        view["ready"] = running and port_open(job.get("url"))
        view["url"] = job.get("url")
    return view


def kill_group(process):
    for sig, wait in ((signal.SIGINT, 8), (signal.SIGTERM, 5), (signal.SIGKILL, 3)):
        if not group_alive(process.pid):
            break
        try:
            os.killpg(process.pid, sig)
        except (ProcessLookupError, PermissionError):
            break
        deadline = time.time() + wait
        while time.time() < deadline and group_alive(process.pid):
            process.poll()
            time.sleep(0.2)
    process.poll()


def stop_job(name, action_id):
    with jobs_lock:
        job = jobs.get((name, action_id))
    if not job:
        return
    job["stopped"] = True
    kill_group(job["process"])
    if job.get("stop_cmd"):
        with open(log_path(name, action_id), "ab") as log:
            try:
                subprocess.run(["/bin/sh", "-c", job["stop_cmd"]], cwd=job["cwd"], env=clean_env(),
                               stdin=subprocess.DEVNULL, stdout=log, stderr=log, timeout=120)
            except subprocess.TimeoutExpired:
                log.write(b"\n[dashboard] stop command timed out\n")


def watch(job, timeout):
    try:
        job["process"].wait(timeout=timeout)
    except subprocess.TimeoutExpired:
        job["timed_out"] = True
        kill_group(job["process"])
    job["ended"] = time.time()


def open_terminal(folder, name, action_id, command):
    script = STATE / "terminal" / f"{log_path(name, action_id).stem}.command"
    script.parent.mkdir(parents=True, exist_ok=True)
    script.write_text(f"#!/bin/sh\ncd {shlex.quote(str(folder))} || exit 1\n{command}\n")
    script.chmod(0o700)
    subprocess.run(["open", "-a", "Terminal", str(script)], check=True)


def run_action(name, action_id, user_input):
    folder = folder_of(name)
    action = action_of(folder, action_id)
    kind = action.get("kind", "task")
    command = action.get("cmd")
    if not command:
        raise Refused("This action has no command")
    if kind == "terminal":
        open_terminal(folder, name, action_id, command)
        return {"opened": True}
    env = clean_env()
    if "input" in action:
        env["INPUT"] = user_input if user_input is not None else action["input"].get("default", "")
    path = log_path(name, action_id)
    path.parent.mkdir(parents=True, exist_ok=True)
    with jobs_lock:
        existing = jobs.get((name, action_id))
        if existing and job_view(existing)["running"]:
            raise Refused("Already running", 409)
        if kind == "service" and port_open(action.get("url")):
            raise Refused(f"Something is already listening at {action['url']}", 409)
        with open(path, "wb") as log:
            process = subprocess.Popen(["/bin/sh", "-c", command], cwd=folder, env=env, stdin=subprocess.DEVNULL,
                                       stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
        job = {"process": process, "kind": kind, "started": time.time(), "url": action.get("url"),
               "stop_cmd": action.get("stop_cmd"), "cwd": folder}
        jobs[(name, action_id)] = job
    timeout = None if kind == "service" else action.get("timeout", 600)
    threading.Thread(target=watch, args=(job, timeout), daemon=True).start()
    return {"started": True}


def run_check(name):
    folder = folder_of(name)
    manifest, error = manifest_of(folder)
    if not manifest or not manifest.get("check"):
        result = {"ok": None, "output": error or "No check defined", "at": time.time()}
    else:
        try:
            done = subprocess.run(["/bin/sh", "-c", manifest["check"]], cwd=folder, env=clean_env(),
                                  stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                  timeout=90, start_new_session=True)
            output = ANSI.sub("", done.stdout.decode("utf-8", "replace"))[-4000:]
            result = {"ok": done.returncode == 0, "output": output, "at": time.time()}
        except subprocess.TimeoutExpired:
            result = {"ok": False, "output": "Check timed out after 90 s", "at": time.time()}
    with checks_lock:
        all_checks = read_json(STATE / "checks.json", {})
        all_checks[name] = result
        STATE.mkdir(exist_ok=True)
        (STATE / "checks.json").write_text(json.dumps(all_checks))
    return result


def measure_sizes():
    for name, folder in folders().items():
        done = subprocess.run(["du", "-sk", str(folder)], capture_output=True, text=True)
        if done.stdout:
            sizes[name] = int(done.stdout.split()[0]) * 1024


def from_notes(folder):
    try:
        found = re.search(r"^## What it is\s*\n+(.+)$", (folder / "NOTES.md").read_text(), re.M)
        return found.group(1).strip() if found else ""
    except OSError:
        return ""


def summary(name, folder, all_checks):
    manifest, error = manifest_of(folder)
    data = manifest or {}
    saved = saved_keys(folder)
    with jobs_lock:
        mine = {a: j for (n, a), j in jobs.items() if n == name}
    return {
        "name": name,
        "title": data.get("title") or name,
        "repo": data.get("repo"),
        "category": data.get("category", ""),
        "summary": data.get("summary") or from_notes(folder),
        "status": data.get("status", "not set up"),
        "status_note": error or data.get("status_note", ""),
        "checked": data.get("checked"),
        "rank": data.get("rank"),
        "path": str(folder),
        "size": sizes.get(name),
        "check": all_checks.get(name),
        "has_check": bool(data.get("check")),
        "shots": shots(folder),
        "keys": [{**k, "saved": k.get("env") in saved} for k in data.get("keys", [])],
        "actions": data.get("actions", []),
        "jobs": {a: job_view(j) for a, j in mine.items()},
    }


def listing():
    all_checks = read_json(STATE / "checks.json", {})
    return [summary(n, f, all_checks) for n, f in folders().items()]


def editable_files(folder):
    files = [p.name for p in folder.iterdir()
             if p.is_file() and not p.is_symlink() and not p.name.startswith(".")
             and (p.suffix in EDITABLE_SUFFIXES or p.name in {"Modelfile", "Dockerfile"})]
    return sorted(files, key=lambda n: (n != "NOTES.md", n != "experiment.json", n))


def shots(folder):
    directory = folder / "shots"
    if not directory.is_dir():
        return []
    found = [p.name for p in directory.iterdir()
             if p.is_file() and not p.is_symlink() and p.suffix.lower() in IMAGE_TYPES and not p.name.startswith(".")]
    return sorted(found, key=lambda n: (not n.startswith("cover."), n))


def media_file(name, filename):
    folder = folder_of(name)
    directory = (folder / "shots").resolve()
    path = (directory / filename).resolve()
    if path.parent != directory or not path.is_file() or path.is_symlink() or path.suffix.lower() not in IMAGE_TYPES:
        raise Refused("No such image", 404)
    return path.read_bytes(), IMAGE_TYPES[path.suffix.lower()]


def outputs(folder):
    out = folder / "out"
    if not out.is_dir():
        return []
    files = [p for p in out.rglob("*") if p.is_file() and not p.is_symlink() and not p.name.startswith(".")
             and "node_modules" not in p.parts]
    files.sort(key=lambda p: p.stat().st_mtime, reverse=True)
    return [{"path": str(p.relative_to(out)), "size": p.stat().st_size} for p in files[:30]]


def editable_path(folder, filename):
    if filename not in editable_files(folder):
        raise Refused("That file cannot be edited here", 404)
    return folder / filename


def save_file(folder, filename, content):
    path = editable_path(folder, filename)
    if filename == "experiment.json":
        try:
            if not isinstance(json.loads(content), dict):
                raise ValueError("it must be a JSON object")
        except ValueError as error:
            raise Refused(f"Not saved, invalid JSON: {error}")
    backups = STATE / "backups" / folder.name
    backups.mkdir(parents=True, exist_ok=True)
    shutil.copy2(path, backups / f"{int(time.time())}-{filename}")
    path.write_text(content)


def open_thing(name, what, file=None):
    folder = folder_of(name)
    manifest, _ = manifest_of(folder)
    clone = clone_of(folder, manifest)
    if what == "finder":
        command = ["open", str(folder)]
    elif what == "terminal":
        command = ["open", "-a", "Terminal", str(clone or folder)]
    elif what == "editor":
        code = shutil.which("code")
        command = [code, str(folder)] if code else ["open", "-a", "TextEdit", str(folder / "NOTES.md")]
    elif what == "output":
        out = (folder / "out").resolve()
        path = (out / (file or "")).resolve()
        if not path.is_file() or out not in path.parents:
            raise Refused("No such output", 404)
        # Opening some file types would execute third-party output, so those are only revealed.
        command = ["open", str(path)] if path.suffix.lower() in OPENABLE_SUFFIXES else ["open", "-R", str(path)]
    else:
        raise Refused("Unknown target")
    subprocess.run(command, check=True)


def delete(name, confirm):
    folder = folder_of(name)
    if confirm != name:
        raise Refused("Type the folder name to confirm")
    with jobs_lock:
        mine = [a for (n, a) in jobs if n == name]
    for action_id in mine:
        stop_job(name, action_id)
    trash = Path.home() / ".Trash"
    target = trash / f"{name}-{time.strftime('%Y%m%d-%H%M%S')}"
    renamed = folder.with_name(target.name)
    folder.rename(renamed)
    try:
        if Path("/usr/bin/trash").exists():
            subprocess.run(["/usr/bin/trash", str(renamed)], check=True, capture_output=True)
        else:
            renamed.rename(target)
    except (OSError, subprocess.CalledProcessError) as error:
        renamed.rename(folder)
        raise Refused(f"Could not move to Trash: {error}", 500)
    with jobs_lock:
        for action_id in mine:
            jobs.pop((name, action_id), None)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send(self, code, body, content_type="application/json"):
        data = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        self.wfile.write(data)

    def handle_request(self, method):
        # The Host check stops DNS rebinding; the token header stops other pages from driving this server.
        if self.headers.get("Host") not in {f"127.0.0.1:{PORT}", f"localhost:{PORT}"}:
            return self.send(403, {"error": "Bad host"})
        url = urlsplit(self.path)
        parts = [p for p in url.path.split("/") if p]
        if method == "GET" and not parts:
            page = (HERE / "index.html").read_text().replace("__TOKEN__", TOKEN)
            return self.send(200, page.encode(), "text/html; charset=utf-8")
        if method == "GET" and len(parts) == 3 and parts[0] == "media":
            try:
                data, content_type = media_file(parts[1], unquote(parts[2]))
            except Refused as error:
                return self.send(error.code, {"error": str(error)})
            return self.send(200, data, content_type)
        if not secrets.compare_digest(self.headers.get("X-Token", ""), TOKEN):
            return self.send(403, {"error": "Reload the page"})
        try:
            body = {}
            if method == "POST":
                length = int(self.headers.get("Content-Length") or 0)
                if length > 2_000_000:
                    raise Refused("Too large", 413)
                body = json.loads(self.rfile.read(length) or b"{}")
            query = {k: v[0] for k, v in parse_qs(url.query).items()}
            self.send(200, route(method, parts, query, body))
        except Refused as error:
            self.send(error.code, {"error": str(error)})
        except Exception as error:
            self.send(500, {"error": f"{type(error).__name__}: {error}"})

    def do_GET(self):
        self.handle_request("GET")

    def do_POST(self):
        self.handle_request("POST")


def route(method, parts, query, body):
    match (method, parts):
        case ("GET", ["api", "experiments"]):
            return listing()
        case ("GET", ["api", "experiments", name]):
            folder = folder_of(name)
            return {"files": editable_files(folder), "outputs": outputs(folder)}
        case ("GET", ["api", "experiments", name, "file"]):
            return {"content": editable_path(folder_of(name), query.get("name")).read_text()}
        case ("GET", ["api", "experiments", name, "log", action_id]):
            folder_of(name)
            with jobs_lock:
                job = jobs.get((name, action_id))
            return {"log": tail(log_path(name, action_id)), "job": job_view(job) if job else None}
        case ("POST", ["api", "experiments", name, "run", action_id]):
            return run_action(name, action_id, body.get("input"))
        case ("POST", ["api", "experiments", name, "stop", action_id]):
            folder_of(name)
            stop_job(name, action_id)
            return {"stopped": True}
        case ("POST", ["api", "experiments", name, "check"]):
            return run_check(name)
        case ("POST", ["api", "experiments", name, "keys"]):
            save_key(folder_of(name), body.get("env"), body.get("value", ""))
            return {"saved": True}
        case ("POST", ["api", "experiments", name, "file"]):
            save_file(folder_of(name), body.get("name"), body.get("content", ""))
            return {"saved": True}
        case ("POST", ["api", "experiments", name, "open"]):
            open_thing(name, body.get("what"), body.get("file"))
            return {"opened": True}
        case ("POST", ["api", "experiments", name, "delete"]):
            delete(name, body.get("confirm"))
            return {"deleted": True}
    raise Refused("Not found", 404)


def shutdown(*_):
    with jobs_lock:
        running = [key for key, job in jobs.items() if job_view(job)["running"]]
    for name, action_id in running:
        print(f"Stopping {name} / {action_id}")
        stop_job(name, action_id)
    os._exit(0)


def main():
    STATE.mkdir(exist_ok=True)
    url = f"http://127.0.0.1:{PORT}/"
    try:
        server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    except OSError:
        print(f"Already running at {url}")
        if "--open" in sys.argv:
            webbrowser.open(url)
        return
    for sig in (signal.SIGINT, signal.SIGTERM, signal.SIGHUP):
        signal.signal(sig, shutdown)
    threading.Thread(target=measure_sizes, daemon=True).start()
    print(f"Experiments dashboard: {url}\nPress Ctrl+C to stop it and anything it started.")
    if "--open" in sys.argv:
        threading.Timer(0.5, webbrowser.open, [url]).start()
    server.serve_forever()


if __name__ == "__main__":
    main()
