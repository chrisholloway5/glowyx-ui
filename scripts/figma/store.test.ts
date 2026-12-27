import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { type Kept, keep, readKept } from "./store.ts";

let folder = "";
beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "kept-"));
});
afterAll(() => rmSync(folder, { recursive: true, force: true }));

const kept: Kept = { hash: "1", made: [], pictures: {}, odd: {}, gave: {}, spots: [] };

it("gives back what was kept, and leaves no half-written file behind", () => {
  keep("button", kept, folder);
  keep("button", { ...kept, hash: "2" }, folder);
  expect(readKept("button", folder)?.hash).toBe("2");
  expect(readdirSync(folder)).toEqual(["button.json"]);
});

it("knows nothing of a piece that was never read, or whose file is broken", () => {
  expect(readKept("card", folder)).toBeUndefined();
  writeFileSync(join(folder, "card.json"), '{"hash": "1", "ma');
  expect(readKept("card", folder)).toBeUndefined();
});
