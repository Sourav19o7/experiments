import html, os, pathlib, re, shutil, sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlsplit

ROOT = pathlib.Path("awesome-design-md/design-md")
HEX = re.compile(r"#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z])")


def block(front, key):
    found = re.search(rf"(?ms)^{key}:\n(.*?)(?=^\S|\Z)", front)
    return found.group(1) if found else ""


def load(folder):
    text = (folder / "DESIGN.md").read_text(errors="replace")
    front = text.split("\n---", 1)[0] if text.startswith("---") else ""
    colors = re.findall(r'(?m)^  ([\w.-]+):\s*["\']?(#[0-9a-fA-F]{3,8})\b', block(front, "colors"))
    if not colors:
        colors = [(c, c) for c in dict.fromkeys(HEX.findall(text))]
    styles = []
    for name, body in re.findall(r"(?m)^  ([\w.-]+):\n((?:    .*\n)+)", block(front, "typography")):
        values = dict(re.findall(r'(?m)^    (\w+):\s*"?([^"\n]+?)"?\s*$', body))
        styles.append((name, values))
    described = re.search(r'(?m)^description:\s*"?(.+?)"?\s*$', front)
    description = described.group(1) if described else next(
        (line for line in text.splitlines() if len(line) > 80 and not line.startswith(("#", "|", "-"))), "")
    fonts = list(dict.fromkeys(v["fontFamily"].split(",")[0].strip("'\" ") for _, v in styles if "fontFamily" in v))
    return {"slug": folder.name, "text": text, "colors": colors, "styles": styles, "fonts": fonts, "description": description}


def all_designs():
    return [load(f) for f in sorted(ROOT.iterdir()) if (f / "DESIGN.md").is_file()]


def matching(query):
    words = query.lower().split()
    found = []
    for d in all_designs():
        head = " ".join([d["slug"], d["description"], *d["fonts"]]).lower()
        if all(w in head for w in words):
            found.append(d)
    return sorted(found, key=lambda d: not any(w in d["slug"] for w in words))


def swatch(value, label=""):
    if not HEX.fullmatch(value):
        return ""
    return f'<span class="sw"><i style="background:{value}"></i>{html.escape(label)}</span>'


def style_row(name, v):
    css = []
    for key, prop in (("fontFamily", "font-family"), ("fontSize", "font-size"), ("fontWeight", "font-weight"), ("letterSpacing", "letter-spacing"), ("lineHeight", "line-height")):
        value = v.get(key, "")
        if re.fullmatch(r"[\w .,'%-]+", value):
            css.append(f"{prop}:{value}")
    meta = " / ".join(v.get(k, "") for k in ("fontSize", "fontWeight") if v.get(k))
    return f'<div class="type"><small>{html.escape(name)} {html.escape(meta)}</small><div style="{html.escape(";".join(css))}">The quick brown fox</div></div>'


def page(title, body):
    return f"""<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>{html.escape(title)}</title>
<style>body{{font:14px/1.5 system-ui;margin:24px auto;max-width:1000px;padding:0 16px;color:#222;background:#fff}}
a{{color:#0a58ca}}.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}}
.card{{border:1px solid #ddd;border-radius:8px;padding:10px}}.sw{{display:inline-block;margin:0 6px 6px 0;font-size:11px;text-align:center}}
.sw i{{display:block;width:34px;height:34px;border:1px solid #ccc;border-radius:6px;margin:auto}}.card .sw i{{width:22px;height:22px}}
.type{{border-bottom:1px solid #eee;padding:8px 0;overflow:hidden}}pre{{white-space:pre-wrap;background:#f6f6f6;padding:12px;border-radius:8px}}</style>{body}"""


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        url = urlsplit(self.path)
        if url.path == "/":
            query = parse_qs(url.query).get("q", [""])[0]
            found = matching(query)
            cards = "".join(
                f'<div class="card"><a href="/{d["slug"]}"><b>{html.escape(d["slug"])}</b></a><br>'
                + "".join(swatch(c) for _, c in d["colors"][:6]) + f'<br><small>{html.escape(", ".join(d["fonts"][:2]))}</small></div>'
                for d in found)
            body = f'<h1>{len(found)} DESIGN.md files</h1><form><input name="q" value="{html.escape(query)}" placeholder="name, font or style word"> <button>Search</button></form><div class="grid">{cards}</div>'
            return self.send(page("DESIGN.md library", body))
        slug = unquote(url.path.strip("/"))
        folder = ROOT / slug
        if "/" in slug or slug.startswith(".") or not (folder / "DESIGN.md").is_file():
            return self.send(page("Not found", "<h1>Not found</h1>"), 404)
        d = load(folder)
        body = (f'<p><a href="/">All designs</a></p><h1>{html.escape(slug)}</h1><p>{html.escape(d["description"])}</p><h2>Colours</h2>'
                + "".join(swatch(c, n) for n, c in d["colors"][:60]) + "<h2>Type (system fallback for fonts you do not have)</h2>"
                + "".join(style_row(n, v) for n, v in d["styles"]) + f'<h2>DESIGN.md</h2><pre>{html.escape(d["text"])}</pre>')
        self.send(page(slug, body))

    def send(self, body, code=200):
        data = body.encode()
        self.send_response(code)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        # The files are third-party text, so the page may not run scripts or load anything.
        self.send_header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        pass


def main():
    command = sys.argv[1]
    query = (os.environ.get("INPUT") or "").strip()
    if command == "serve":
        print("DESIGN.md library on http://127.0.0.1:8795", flush=True)
        ThreadingHTTPServer(("127.0.0.1", 8795), Handler).serve_forever()
    elif command == "search":
        found = matching(query or "dark")
        print(f"{len(found)} designs match '{query or 'dark'}':")
        for d in found[:15]:
            print(f"\n{d['slug']}\n  colours: {', '.join(f'{n} {c}' if n != c else c for n, c in d['colors'][:4])}")
            if d["fonts"]:
                print(f"  fonts: {', '.join(d['fonts'][:3])}")
            print(f"  {d['description'][:160]}")
    elif command == "copy":
        slug = (query or "stripe").lower()
        names = [f.name for f in ROOT.iterdir() if (f / "DESIGN.md").is_file()]
        if slug not in names:
            close = sorted(n for n in names if slug in n)
            sys.exit(f"No design called '{slug}'." + (f" Did you mean: {', '.join(close)}" if close else " Use Search first."))
        pathlib.Path("out").mkdir(exist_ok=True)
        target = pathlib.Path(f"out/{slug}/DESIGN.md")
        target.parent.mkdir(exist_ok=True)
        shutil.copy(ROOT / slug / "DESIGN.md", target)
        print(f"Wrote {target.resolve()}\nCopy it into your project root and tell your agent to build the page in this style.")


main()
