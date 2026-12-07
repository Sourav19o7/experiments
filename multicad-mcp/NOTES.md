# multiCAD-mcp

Upstream: https://github.com/AnCode666/multiCAD-mcp

Clone: `multiCAD-mcp/` (shallow)

## What it is

MCP server for several CAD programs. Apache-2.0. Owner matched by name and license.

Source: @laeshaai Instagram reel(s) Dglz9MPBmO8.

## How to run

- `./tools.sh`: starts the server over stdio with `probe.py`, lists tools, tries to connect.
- `./web.sh`: the web panel on http://127.0.0.1:8761/ (upstream default port is 8888).
- `./check.sh`: modules import.
- Setup: `uv export --frozen --no-dev --no-emit-project --no-hashes --project multiCAD-mcp -o requirements.lock.txt`, drop the `pywin32==` line into `requirements.mac.txt`, then `uv venv --python 3.12 .venv && uv pip install --python .venv/bin/python -r requirements.mac.txt`.

## Results (2026-12-08)

- Use the versions in `uv.lock`: `pyproject.toml` alone resolves `mcp` 2.x, which breaks the import.
- `launch.py` loads `winstub/` and reports `sys.platform` as `win32` while the adapters import. Any COM use fails.
- 7 tools listed; `connect` fails with no CAD found. The panel loads (it fetches a font from Google Fonts).
- Blocked: all drawing, query, export and file operations need Windows plus a supported CAD program.
- Its config writes exports to `~/Documents/multiCAD Exports` and allows arbitrary output paths. Nothing was written there.
