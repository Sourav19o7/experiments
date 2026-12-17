import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

const bin = join(import.meta.dirname, "bin/uc-whatsapp");

async function run(readOnly, port) {
  const home = mkdtempSync(join(tmpdir(), "uc-smoke-"));
  const env = { PATH: process.env.PATH, HOME: home, UC_HOME: home, UC_WHATSAPP_PORT: port, UC_WHATSAPP_READ_ONLY: readOnly };
  const child = spawn(bin, [], { env, stdio: ["pipe", "pipe", "inherit"] });
  const waiting = new Map();
  createInterface({ input: child.stdout }).on("line", (line) => {
    const m = JSON.parse(line);
    waiting.get(m.id)?.(m);
  });
  let id = 0;
  const call = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const n = ++id;
      const timer = setTimeout(() => reject(new Error(`${method} timed out`)), 30000);
      waiting.set(n, (m) => {
        clearTimeout(timer);
        m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result);
      });
      child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: n, method, params }) + "\n");
    });
  try {
    const init = await call("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "smoke", version: "0" } });
    child.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
    const { tools } = await call("tools/list");
    console.log(`\nread-only=${readOnly}: ${init.serverInfo.name}, ${tools.length} tools`);
    console.log(tools.map((t) => "  " + t.name).join("\n"));
    const status = await call("tools/call", { name: "whatsapp_status", arguments: {} });
    console.log("status:", status.content[0].text);
    return tools.map((t) => t.name);
  } finally {
    child.kill();
    console.log(execFileSync(bin, ["stop"], { env }).toString().trim());
    rmSync(home, { recursive: true, force: true });
  }
}

const safe = await run("1", "47832");
const full = await run("0", "47833");
const removed = full.filter((t) => !safe.includes(t));
console.log("\nremoved by read-only:", removed.join(", "));
if (removed.length !== 7) process.exit(1);
