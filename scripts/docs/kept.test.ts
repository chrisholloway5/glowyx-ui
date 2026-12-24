import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { keptIn } from "./kept.ts";

let folder: string;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "glowyx-kept-"));
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

it("makes a thing once for each text and each way of making it", async () => {
  const made: string[] = [];
  const make = (name: string) => async () => {
    made.push(name);
    return name;
  };
  const first = keptIn(folder);
  expect(await first.of("a", "text", make("one"))).toBe("one");
  const later = keptIn(folder);
  expect(await later.of("a", "text", make("two"))).toBe("one");
  expect(await later.of("b", "text", make("three"))).toBe("three");
  expect(await later.of("a", "other", make("four"))).toBe("four");
  expect(made).toEqual(["one", "three", "four"]);
});

it("removes what was kept and isn't asked for any more", async () => {
  await keptIn(folder).of("a", "old", async () => "old");
  const later = keptIn(folder);
  await later.of("a", "new", async () => "new");
  later.prune();
  expect(readdirSync(folder)).toHaveLength(1);
});
