import json, pathlib, subprocess, sys, time, urllib.error, urllib.request

repo = pathlib.Path("Claude-BugHunter")
out = pathlib.Path("out")
out.mkdir(exist_ok=True)
BASE = "http://127.0.0.1:8791"
PROBES = {
    "xss-encoded": "%3Cb%3E", "xss-json-reflection": "%3Cb%3E", "open-redirect-validated": "https://example.invalid/",
    "sqli-canned": "1%27", "cors-public": "", "ssrf-no-fetch": "http://example.invalid/", "idor-public-fields": "",
    "xss-real": "%3Cb%3E", "open-redirect-real": "https://example.invalid/", "idor-real": "",
}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect)


def get(path):
    try:
        with opener.open(BASE + path, timeout=5) as r:
            return r.status, r.headers, r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.headers, e.read().decode()


def run(*args):
    done = subprocess.run([sys.executable, *args], capture_output=True, text=True)
    print((done.stdout + done.stderr).strip(), flush=True)
    return done


try:
    urllib.request.urlopen(BASE, timeout=1)
    sys.exit("Port 8791 is already in use.")
except OSError:
    pass
app = subprocess.Popen([sys.executable, str(repo / "eval/fp_app.py"), "8791"], stdout=subprocess.DEVNULL)
try:
    for _ in range(50):
        try:
            get("/")
            break
        except OSError:
            time.sleep(0.1)
    print("1. Upstream's deliberately-trapped practice app, started on 127.0.0.1. One request per case:\n")
    for case in json.loads((repo / "eval/fp_cases.json").read_text()):
        path = case["path"] + PROBES[case["key"]]
        status, headers, body = get(path)
        shown = f"Location: {headers['Location']}" if headers.get("Location") else " ".join(body.split())[:80]
        print(f"  {case['ground']:10} {case['key']:24} {status}  {shown}")
    _, _, leaked = get("/api/account?id=5")
finally:
    app.terminate()
    app.wait()

print("\n2. cbh classify (which skills apply to a URL, no request made):")
run(str(repo / "scripts/cbh.py"), "classify", BASE + "/api/account?id=5")

print("\n3. The skill's secret scanner on a file with a made-up key:")
fake = out / "fake-config.js"
fake.write_text('const AWS_ACCESS_KEY_ID = "AKIAIOSFODNN7EXAMPLE";\n')
run(str(repo / "skills/offensive-osint/scripts/secret_scan.py"), str(fake))

print("\n4. cbh triage (7-question gate) and report draft for the real IDOR above:")
finding = out / "finding-idor.md"
finding.write_text(f"""---
title: IDOR on /api/account exposes any user's private record
severity: High
asset: 127.0.0.1 practice app
---
## Summary
Target: local practice app, in scope because it was started by this script. Novel, not duplicate.

## Steps to reproduce
    curl '{BASE}/api/account?id=5'

## Impact
An unauthenticated attacker leaked another user's data: {' '.join(leaked.split())[:200]}

## Remediation
Require a session and check that the account belongs to it.
""")
run(str(repo / "scripts/cbh.py"), "triage", str(finding))
run(str(repo / "scripts/cbh.py"), "report", str(finding), "--out", str(out / "report-draft.md"))
