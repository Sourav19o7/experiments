# CAD-MCP

Upstream: https://github.com/daobataotie/CAD-MCP

Clone: `CAD-MCP/` (shallow)

## What it is

CAD MCP server. MIT. Owner matched by name and license.

Source: @laeshaai Instagram reel(s) Dglz9MPBmO8.

## How to run

- `./tools.sh`: starts the server over stdio with `probe.py` (an MCP client), lists tools, calls `draw_line`.
- `./check.sh`: venv and stand-in imports.
- Setup: `uv venv --python 3.12 .venv && uv pip install --python .venv/bin/python "mcp>=1.12,<2" "pydantic>=2" "Pillow>=10"` (`pywin32` cannot install on macOS).

## Results (2026-12-08)

- `winstub/` stands in for `win32com` and `pythoncom` so the server imports. It raises on any COM use.
- 35 tools listed. `draw_line` returns a failure saying no CAD could be started, as expected.
- Blocked: everything that draws, queries or saves needs Windows plus AutoCAD, GstarCAD or ZWCAD.
- The server writes `src/cad_mcp.log` inside the clone (covered by its `.gitignore`).
- It exposes `send_command`, which passes any text to the CAD command line.
