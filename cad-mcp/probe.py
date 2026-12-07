import asyncio, os, pathlib, sys

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

root = pathlib.Path(__file__).resolve().parent


async def main():
    server = StdioServerParameters(
        command=sys.executable,
        args=["-B", str(root / "CAD-MCP/src/server.py")],
        env={**os.environ, "PYTHONPATH": str(root / "winstub")},
        cwd=str(root / "out"),
    )
    with open(root / "out/server.log", "w") as log:
        async with stdio_client(server, errlog=log) as (read, write):
            async with ClientSession(read, write) as session:
                info = await session.initialize()
                tools = (await session.list_tools()).tools
                print(f"Started: {info.serverInfo.name} {info.serverInfo.version}")
                print(f"{len(tools)} tools:")
                for t in tools:
                    first = (t.description or "").strip().splitlines()[0:1]
                    print(f"  {t.name:22} {first[0] if first else ''}")
                if "--call" in sys.argv:
                    print("\nCalling draw_line, which needs a running Windows CAD:")
                    r = await session.call_tool("draw_line", {"start_point": [0, 0], "end_point": [100, 0]})
                    for c in r.content:
                        print("  " + getattr(c, "text", c.type))


asyncio.run(asyncio.wait_for(main(), 60))
