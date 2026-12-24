import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { shareSize } from "../../apps/docs/src/content/share.ts";
import { loadItems, repo } from "../items/load.ts";
import { SITE_SHARE_FILE } from "./assets/texts.ts";
import { type Share, writeShares } from "./share.ts";

const items = await loadItems();
const name = (id: string) => `${id}.jpg`;
let out: string;
let from: string;
let drawn: string[];

/** Writes an empty file for each image and notes its name, in place of a browser. */
const draw = async (shares: ReadonlyMap<string, Share>) => {
  drawn = [...shares.values()].map((share) => share.name);
  for (const file of shares.keys()) writeFileSync(file, "");
};
const write = (ids?: string[], all = items) =>
  writeShares(all, { out, from, draw, ...(ids && { ids }) });

beforeEach(() => {
  out = mkdtempSync(join(tmpdir(), "glowyx-share-"));
  from = mkdtempSync(join(tmpdir(), "glowyx-pictures-"));
  writeFileSync(join(from, "button-light.webp"), "1");
  writeFileSync(join(from, "dialog-light.webp"), "1");
});
afterEach(() => {
  for (const folder of [out, from]) rmSync(folder, { recursive: true, force: true });
});

describe("the share images", () => {
  it("are drawn for the pieces whose picture is there, and once", async () => {
    expect(await write()).toEqual({ written: 2, removed: 0 });
    expect(drawn.sort()).toEqual(["Button", "Dialog"]);
    expect(await write()).toEqual({ written: 0, removed: 0 });
  });

  it("are drawn again when the picture or the words have changed", async () => {
    await write();
    writeFileSync(join(from, "button-light.webp"), "2");
    await write();
    expect(drawn).toEqual(["Button"]);
    const renamed = items.map((item) =>
      item.id === "dialog" ? { ...item, title: "Window" } : item,
    );
    await write(undefined, renamed as typeof items);
    expect(drawn).toEqual(["Window"]);
  });

  it("are drawn when asked for by name, and leave the others as they were", async () => {
    await write();
    writeFileSync(join(from, "dialog-light.webp"), "2");
    await write(["button"]);
    expect(drawn).toEqual(["Button"]);
    await write();
    expect(drawn).toEqual(["Dialog"]);
  });

  it("go with the piece or its picture", async () => {
    await write();
    writeFileSync(join(out, name("gone")), "");
    rmSync(join(from, "dialog-light.webp"));
    expect(await write()).toEqual({ written: 0, removed: 2 });
    expect(readdirSync(out).sort()).toEqual([name("button"), "made.json"]);
  });

  it("include one for all other pages, in the repository", async () => {
    const file = join(repo, SITE_SHARE_FILE);
    expect(existsSync(file)).toBe(true);
    const { width, height, format } = await sharp(readFileSync(file)).metadata();
    expect({ width, height, format }).toEqual({ ...shareSize, format: "jpeg" });
  });
});
