import html, os, pathlib, re, sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlsplit

RULES = pathlib.Path("userinterface-wiki/skills/rules")
CONTENT = pathlib.Path("userinterface-wiki/content")


def pages():
    found = {}
    for path in sorted(CONTENT.glob("*/index.mdx")):
        found["article/" + path.parent.name] = path
    for path in sorted(RULES.glob("*.md")):
        if not path.name.startswith("_"):
            found["rule/" + path.stem] = path
    return found


def load(path):
    text = path.read_text()
    meta = {}
    front = re.match(r"---\n(.*?)\n---\n", text, re.S)
    if front:
        meta = {k: v.strip().strip('"') for k, v in re.findall(r"(?m)^(\w+):\s*(.*)$", front.group(1))}
        text = text[front.end():]
    return meta, text


def search(query):
    words = query.lower().split()
    hits = []
    for key, path in pages().items():
        meta, text = load(path)
        title = meta.get("title", key)
        hay = f"{key} {title} {meta.get('tags', '')} {text}".lower()
        if all(w in hay for w in words):
            strong = all(w in f"{key} {title} {meta.get('tags', '')}".lower() for w in words)
            hits.append((not strong, key, title, meta.get("impact", ""), text))
    return sorted(hits, key=lambda h: (h[0], not h[1].startswith("rule/"), h[1]))


def plain_markdown(text):
    # Only prose is rewritten: JSX inside code fences is the article's subject matter.
    parts = re.split(r"(?ms)(^```.*?^```[ \t]*$)", text)
    for i in range(0, len(parts), 2):
        prose = re.sub(r"(?ms)^import\s.*?[\"'];?[ \t]*$", "", parts[i])
        prose = re.sub(r"<(?!(?:Figure|Caption)\b)[A-Z][\w.]*\b[^<]*?/>", "<p><em>[interactive demo, only on the full site]</em></p>", prose, flags=re.S)
        prose = re.sub(r"</?[A-Z][\w.]*\b[^<]*?>", "", prose, flags=re.S)
        parts[i] = prose
    return "".join(parts)


def page(title, body):
    return f"""<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>{html.escape(title)}</title>
<style>body{{font:16px/1.6 system-ui;margin:24px auto;max-width:760px;padding:0 16px;color:#222;background:#fff}}a{{color:#0a58ca}}
pre{{overflow:auto;background:#f6f6f6;padding:12px;border-radius:8px;font-size:13px}}table{{border-collapse:collapse}}td,th{{border:1px solid #ddd;padding:4px 8px}}</style>{body}"""


def listing(query):
    items = {"article": [], "rule": []}
    for _, key, title, impact, _ in search(query):
        items[key.split("/")[0]].append(f'<li><a href="/{key}">{html.escape(title)}</a> <small>{html.escape(impact)}</small></li>')
    return (f'<h1>User Interface Wiki</h1><form><input name="q" value="{html.escape(query)}" placeholder="search"> <button>Search</button></form>'
            + "".join(f"<h2>{len(v)} {k}s</h2><ul>{''.join(v)}</ul>" for k, v in items.items() if v))


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        import markdown
        url = urlsplit(self.path)
        if url.path == "/":
            return self.send(page("User Interface Wiki", listing(parse_qs(url.query).get("q", [""])[0])))
        path = pages().get(unquote(url.path.strip("/")))
        if not path:
            return self.send(page("Not found", "<h1>Not found</h1>"), 404)
        meta, text = load(path)
        title = meta.get("title", path.stem)
        body = markdown.markdown(plain_markdown(text), extensions=["fenced_code", "tables", "footnotes"])
        heading = f"<h1>{html.escape(title)}</h1>" if "article/" in url.path else ""
        self.send(page(title, f'<p><a href="/">Index</a></p>{heading}{body}'))

    def send(self, body, code=200):
        data = body.encode()
        self.send_response(code)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        # Article text may carry raw HTML, so the page may not run scripts or load anything.
        self.send_header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        pass


def main():
    if sys.argv[1] == "serve":
        print("User Interface Wiki on http://127.0.0.1:8796", flush=True)
        ThreadingHTTPServer(("127.0.0.1", 8796), Handler).serve_forever()
    query = (os.environ.get("INPUT") or "exit animation").strip()
    hits = search(query)
    if not hits:
        sys.exit(f"Nothing mentions: {query}")
    print(f"{len(hits)} pages mention '{query}'. Top 3:\n")
    for _, key, title, impact, text in hits[:3]:
        print(f"===== {key}: {title} {impact}\n{plain_markdown(text).replace("<p><em>", "").replace("</em></p>", "").strip()[:1200]}\n")
    if hits[3:]:
        print("Also: " + ", ".join(h[1] for h in hits[3:25]))


main()
