import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { ask } from "./apps.ts";

const app = mkdtempSync(join(tmpdir(), "glowyx-registry-"));

/** A shadcn that answers with so many items, and ends as the real one does: at once, by process.exit(). */
beforeAll(() => {
  const folder = join(app, "node_modules/shadcn");
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, "package.json"), JSON.stringify({ bin: "./cli.cjs" }));
  writeFileSync(
    join(folder, "cli.cjs"),
    `const items = Array.from({ length: Number(process.argv[3]) }, (_, i) => ({ name: "item-" + i }));
if (items.length === 0) { console.error("No such item"); process.exit(1); }
console.log(JSON.stringify(items)); process.exit(0);`,
  );
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterAll(() => {
  vi.restoreAllMocks();
  rmSync(app, { recursive: true, force: true });
});

it("reads the whole of a long answer, though shadcn ends without waiting for a pipe", async () => {
  // About 4 MB: more than a pipe holds anywhere.
  expect(await ask(app, ["view", "200000"])).toHaveLength(200_000);
});

it("says what shadcn said when it fails", async () => {
  await expect(ask(app, ["view", "0"])).rejects.toThrow("shadcn view: No such item");
});
