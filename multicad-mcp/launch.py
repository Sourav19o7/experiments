import asyncio, os, pathlib, runpy, sys

os.environ["FASTMCP_CHECK_FOR_UPDATES"] = "off"

import fastapi, fastmcp, mcp.server.fastmcp, openpyxl, PIL.Image, pydantic, uvicorn

root = pathlib.Path(__file__).resolve().parent
src = root / "multiCAD-mcp/src"
sys.path[:0] = [str(src), str(root / "winstub")]

# The adapters refuse to import unless sys.platform is win32, so fake it for that import only.
real, sys.platform = sys.platform, "win32"
import adapters

sys.platform = real

if __name__ == "__main__":
    if "--web" in sys.argv:
        from web.api import api_app

        uvicorn.run(api_app, host="127.0.0.1", port=8761)
    else:
        sys.argv = [str(src / "server.py")]
        runpy.run_path(sys.argv[0], run_name="__main__")
