// Starts the installed Reopen's own `reopen-mcp` and passes stdin and stdout straight through.
// Nothing of Reopen's engine is in this package, and it opens no connection. With no Reopen
// installed it answers the assistant itself and says how to get it, instead of just dying.
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawn } = require("node:child_process");

function exists(file) {
  // lstat, because the Microsoft Store's alias is a link that stat cannot follow.
  try { fs.lstatSync(file); return true; } catch { return false; }
}

function candidates(platform = process.platform, env = process.env, home = os.homedir()) {
  if (platform === "win32") {
    const local = env.LOCALAPPDATA || path.join(home, "AppData", "Local");
    return [
      path.join(local, "Reopen", "reopen-mcp.exe"),
      path.join(local, "Microsoft", "WindowsApps", "reopen-mcp.exe"),
    ];
  }
  const found = [];
  for (const root of ["/Applications", path.join(home, "Applications")]) {
    let names = [];
    try { names = fs.readdirSync(root); } catch { /* no such folder */ }
    for (const name of names.filter((n) => /^Reopen( PDF Tie-Out)?\.app$/.test(n)).sort()) {
      found.push(path.join(root, name, "Contents", "MacOS", "reopen-mcp"));
    }
  }
  return found;
}

const MISSING =
  "Reopen is not installed on this computer, or it is an older copy without assistant access. " +
  "Get it from https://reopenpdf.app/download/, switch on assistant access in Reopen's Settings, then try again.";

function answerWithoutReopen() {
  const tool = (name) => ({ name, description: MISSING, inputSchema: { type: "object", properties: {} } });
  const send = (id, body) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id, ...body }) + "\n");
  require("node:readline").createInterface({ input: process.stdin }).on("line", (line) => {
    let m;
    try { m = JSON.parse(line); } catch { return; }
    if (m.id === undefined) return;
    if (m.method === "initialize") {
      send(m.id, { result: {
        protocolVersion: (m.params && m.params.protocolVersion) || "2025-06-18",
        capabilities: { tools: {} },
        serverInfo: { name: "reopen", version: "1.0.0" },
      } });
    } else if (m.method === "tools/list") send(m.id, { result: { tools: [tool("convert_pdf"), tool("convert_batch")] } });
    else if (m.method === "tools/call") send(m.id, { result: { content: [{ type: "text", text: MISSING }], isError: true } });
    else if (m.method === "ping") send(m.id, { result: {} });
    else send(m.id, { error: { code: -32601, message: "Method not found" } });
  });
}

function main() {
  const helper = (process.env.REOPEN_MCP ? [process.env.REOPEN_MCP] : candidates()).find(exists);
  if (!helper) return answerWithoutReopen();
  const child = spawn(helper, [], { stdio: "inherit", windowsHide: true });
  child.on("error", (e) => { console.error(`reopen: could not start ${helper}: ${e.message}`); process.exit(1); });
  child.on("exit", (code) => process.exit(code ?? 1));
  for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => child.kill(s));
}

if (require.main === module) main();
module.exports = { candidates };
