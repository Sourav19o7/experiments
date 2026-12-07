import asyncio, json, os, pathlib, sys

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

root = pathlib.Path(__file__).resolve().parent
out = root / "out"


async def call(session, tool, operation, **args):
    r = await session.call_tool(tool, {"operation": operation, **args})
    text = r.content[0].text
    body = json.loads(text) if text.startswith("{") else None
    if r.isError or body is None or body.get("ok") is False or "error" in body and body["error"]:
        sys.exit(f"{tool}.{operation} failed: {text[:500]}")
    return body


async def draw(session, w, h):
    t = 2
    await call(session, "drawing", "create", data={"name": str(out / "room")})
    for name, color in (("WALLS", "white"), ("DOOR", "yellow"), ("FURNITURE", "cyan"), ("NOTES", "green")):
        await call(session, "layer", "create", data={"name": name, "color": color})
    await call(session, "entity", "create_rectangle", x1=0, y1=0, x2=w, y2=h, layer="WALLS")
    await call(session, "entity", "create_rectangle", x1=t, y1=t, x2=w - t, y2=h - t, layer="WALLS")
    await call(session, "entity", "create_line", x1=6, y1=t, x2=6, y2=t + 9, layer="DOOR")
    await call(session, "entity", "create_arc", data={"cx": 6, "cy": t, "radius": 9, "start_angle": 0, "end_angle": 90}, layer="DOOR")
    await call(session, "entity", "create_circle", data={"cx": w / 2, "cy": h / 2, "radius": min(w, h) / 8}, layer="FURNITURE")
    await call(session, "annotation", "create_text", data={"x": w / 2 - 8, "y": h - t - 6, "text": f"ROOM {w:g} x {h:g}", "height": 2.5, "layer": "NOTES"})
    await call(session, "annotation", "create_dimension_linear", data={"x1": 0, "y1": 0, "x2": w, "y2": 0, "dim_x": w / 2, "dim_y": -6})
    await call(session, "annotation", "create_dimension_linear", data={"x1": 0, "y1": 0, "x2": 0, "y2": h, "dim_x": -6, "dim_y": h / 2})
    await call(session, "drawing", "save_as_dxf", data={"path": str(out / "room.dxf")})
    png = out / "room.png"
    png.unlink(missing_ok=True)
    await call(session, "view", "get_screenshot", data={"screenshot_path": str(png)})
    count = await call(session, "entity", "count")
    print(f"Entities in model space: {count['payload']['count']}")
    for f in (out / "room.dxf", png):
        print(f"{f}  ({f.stat().st_size:,} bytes)")


async def main():
    size = None
    if "--tools" not in sys.argv:
        try:
            w, h = (float(v) for v in (os.environ.get("INPUT") or "60 40").replace("x", " ").split())
            assert 20 <= w <= 1000 and 20 <= h <= 1000
        except (ValueError, AssertionError):
            sys.exit("Give width and height between 20 and 1000, e.g. 60 40")
        size = w, h
    server = StdioServerParameters(
        command=sys.executable,
        args=["-B", "-m", "autocad_mcp"],
        env={**os.environ, "AUTOCAD_MCP_BACKEND": "ezdxf"},
        cwd=str(out),
    )
    with open(out / "server.log", "w") as log:
        async with stdio_client(server, errlog=log) as (read, write):
            async with ClientSession(read, write) as session:
                info = await session.initialize()
                tools = (await session.list_tools()).tools
                print(f"{info.serverInfo.name}: {len(tools)} tools: {', '.join(t.name for t in tools)}")
                if size:
                    await draw(session, *size)
                else:
                    status = await call(session, "system", "status")
                    print(json.dumps(status, indent=1))


out.mkdir(exist_ok=True)
asyncio.run(asyncio.wait_for(main(), 90))
