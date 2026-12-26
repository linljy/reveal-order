import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { once } from "node:events";

// One local stdio server, one outstanding request at a time.
export async function withServer(bin, config, options, run) {
  const child = spawn(process.execPath, [bin, "--config", config], {
    ...options, stdio: ["pipe", "pipe", "pipe"], windowsHide: true
  });
  const ended = once(child, "exit").catch(() => []);
  const lines = createInterface({input: child.stdout, crlfDelay: Infinity});
  const inbox = lines[Symbol.asyncIterator]();
  let next = 0, diagnostic = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", s => { diagnostic = (diagnostic + s).slice(-1000); });
  child.stdin.on("error", () => {}); // Early exit is also seen as EOF below.
  const write = data => child.stdin.write(JSON.stringify({jsonrpc: "2.0", ...data}) + "\n");

  async function rpc(method, params) {
    const id = ++next;
    const timeout = setTimeout(() => child.kill(), 20000);
    try {
      write({id, method, params});
      for (;;) {
        const {done, value} = await inbox.next();
        if (done) throw new Error("No MCP response to " + method + ". " + diagnostic);
        const reply = JSON.parse(value);
        if (reply.id !== id) continue;
        if (reply.error) throw new Error(reply.error.message);
        return reply.result;
      }
    } finally { clearTimeout(timeout); }
  }
  try {
    const hello = await rpc("initialize", {
      protocolVersion: "2025-11-25", capabilities: {},
      clientInfo: {name: "reveal-order", version: "1.0.0"}
    });
    if (!hello.capabilities?.tools) throw new Error("Expected MCP tools");
    write({method: "notifications/initialized"});
    return await run(async (name, args = {}) => {
      const response = await rpc("tools/call", {name, arguments: args});
      if (response.isError) throw new Error(response.content[0].text);
      return response.structuredContent ?? JSON.parse(response.content[0].text);
    });
  } finally {
    lines.close();
    child.stdin.end();
    const timer = setTimeout(() => child.kill(), 1800);
    await ended;
    clearTimeout(timer);
  }
}
