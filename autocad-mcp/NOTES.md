# autocad-mcp

Upstream: https://github.com/puran-water/autocad-mcp

Clone: `autocad-mcp/` (shallow)

## What it is

AutoCAD LT MCP server. MIT. Owner matched by name and license.

Source: @laeshaai Instagram reel(s) Dglz9MPBmO8.

## How to run

- `./draw.sh` (`INPUT="60 40"`): MCP client (`mcp_demo.py`) draws a room, writes `out/room.dxf` and `out/room.png`.
- `./tools.sh`: tool list and backend capabilities.
- `./claude.sh`: `claude --mcp-config mcp.json` in `workspace/`.
- `./check.sh`: package imports.
- Setup: `UV_PROJECT_ENVIRONMENT=$PWD/.venv uv sync --frozen --no-dev --project autocad-mcp`.

## Results (2026-12-08)

- ezdxf backend: 8 tools, 8 entities drawn, DXF and PNG written. No PDF plot, zoom or undo in this backend.
- Blocked: the `file_ipc` backend (Windows, AutoCAD LT 2024+; AutoCAD LT for Mac has no AutoLISP).
- `mcp.json` holds absolute paths.
