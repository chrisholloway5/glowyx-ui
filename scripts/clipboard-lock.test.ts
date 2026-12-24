import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { describe, expect, it } from "vitest";
import { takeClipboard } from "../packages/ui/e2e/clipboard.ts";

/** A port that was free a moment ago: not the real one, which a browser test may hold just now. */
async function freePort(): Promise<number> {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  server.close();
  await once(server, "close");
  if (!address || typeof address === "string") throw new Error("no port");
  return address.port;
}

const soon = () => new Promise<"waiting">((resolve) => setTimeout(resolve, 500, "waiting"));

describe("the lock of the browser tests that use the clipboard", () => {
  it("lets one in at a time", async () => {
    const port = await freePort();
    const first = await takeClipboard(port);
    const second = takeClipboard(port);
    expect(await Promise.race([second, soon()])).toBe("waiting");
    await first();
    await (await second)();
  });

  it("is free again when the process that held it dies", async () => {
    const port = await freePort();
    const holder = spawn(process.execPath, [
      "-e",
      `require("node:net").createServer().listen({ port: ${port}, host: "127.0.0.1", exclusive: true }, () => console.log("held"))`,
    ]);
    await once(holder.stdout, "data");
    const next = takeClipboard(port);
    expect(await Promise.race([next, soon()])).toBe("waiting");
    holder.kill("SIGKILL");
    await (await next)();
  });
});
