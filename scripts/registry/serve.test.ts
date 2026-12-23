import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { serveDir } from "./serve.ts";

const root = mkdtempSync(join(tmpdir(), "glowyx-serve-"));
// A sibling of root with a file a traversal would reach, in a folder of its own.
const outside = mkdtempSync(join(tmpdir(), "glowyx-outside-"));
let server: Awaited<ReturnType<typeof serveDir>>;
let port = 0;

beforeAll(async () => {
  mkdirSync(join(root, "r"));
  mkdirSync(join(root, "docs"));
  writeFileSync(join(root, "r", "button.json"), '{"name":"button"}');
  writeFileSync(join(root, "docs", "index.html"), "<h1>Docs</h1>");
  writeFileSync(join(root, "app.css"), "body{}");
  writeFileSync(join(outside, "secret.json"), "{}");
  // Port 0: the OS picks a free port, so a busy fixed port cannot fail the test.
  server = await serveDir(root, 0);
  port = server.port;
});

afterAll(async () => {
  await server.close();
  rmSync(root, { recursive: true, force: true });
  rmSync(outside, { recursive: true, force: true });
});

const get = (path: string) => fetch(`http://127.0.0.1:${port}${path}`);

describe("serveDir", () => {
  it("serves JSON with its content type", async () => {
    const res = await get("/r/button.json");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/^application\/json/);
    expect(await res.json()).toEqual({ name: "button" });
  });

  it("serves index.html for a path ending in /", async () => {
    const res = await get("/docs/");
    expect(res.headers.get("content-type")).toMatch(/^text\/html/);
    expect(await res.text()).toContain("Docs");
  });

  it("serves CSS with its content type", async () => {
    expect((await get("/app.css")).headers.get("content-type")).toMatch(/^text\/css/);
  });

  it("answers 404 for unknown paths", async () => {
    expect((await get("/r/missing.json")).status).toBe(404);
  });

  it("never serves files outside its directory", async () => {
    const target = `${basename(outside)}/secret.json`;
    expect((await get(`/..%2f${target}`)).status).toBe(404);
    expect((await get(`/%2e%2e/${target}`)).status).toBe(404);
  });

  it("listens on the loopback address only", () => {
    expect(server.address).toBe("127.0.0.1");
  });
});
