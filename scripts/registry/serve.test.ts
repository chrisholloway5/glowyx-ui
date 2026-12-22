import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { serveDir } from "./serve.ts";

const port = 4398;
const root = mkdtempSync(join(tmpdir(), "glowyx-serve-"));
let server: { close(): Promise<void> };

beforeAll(async () => {
  mkdirSync(join(root, "r"));
  mkdirSync(join(root, "docs"));
  writeFileSync(join(root, "r", "button.json"), '{"name":"button"}');
  writeFileSync(join(root, "docs", "index.html"), "<h1>Docs</h1>");
  writeFileSync(join(root, "app.css"), "body{}");
  writeFileSync(join(tmpdir(), "glowyx-outside.json"), "{}");
  server = await serveDir(root, port);
});

afterAll(async () => {
  await server.close();
  rmSync(root, { recursive: true, force: true });
});

const get = (path: string) => fetch(`http://localhost:${port}${path}`);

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
    expect((await get("/..%2fglowyx-outside.json")).status).toBe(404);
    expect((await get("/%2e%2e/glowyx-outside.json")).status).toBe(404);
  });
});
