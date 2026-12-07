import asyncio, os, pathlib, sys

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

root = pathlib.Path(__file__).resolve().parent


async def main():
    server = StdioServerParameters(
        command=sys.executable,
        args=["-B", str(root / "launch.py")],
        env=dict(os.environ),
        cwd=str(root / "out"),
    )
    with open(root / "out/server.log", "w") as log:
        async with stdio_client(server, errlog=log) as (read, write):
            async with ClientSession(read, write) as session:
                info = await session.initialize()
                tools = (await session.list_tools()).tools
                print(f"Started: {info.serverInfo.name}, {len(tools)} tools:")
                for t in tools:
                    first = (t.description or "").strip().splitlines()[0:1]
                    print(f"  {t.name:20} {first[0] if first else ''}")
                for name, args in (("manage_session", {"operations": '[{"action": "list_supported"}]'}),
                                   ("manage_session", {"operations": '[{"action": "connect"}]'})):
                    r = await session.call_tool(name, args)
                    print(f"\n{name} {args['operations']}")
                    for c in r.content:
                        print("  " + getattr(c, "text", c.type)[:600])


asyncio.run(asyncio.wait_for(main(), 60))
