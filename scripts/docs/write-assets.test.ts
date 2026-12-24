import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { writeAssets } from "./write-assets.ts";

let folder: string;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "glowyx-assets-"));
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

const texts = async () => new Map([["llms.txt", "All of it"]]);

describe("writeAssets", () => {
  it("writes what the writers give, texts and bytes, and nothing a second time", async () => {
    const bytes = new Uint8Array([0, 200, 255]);
    const fonts = async () => new Map([["fonts/a/a.woff2", bytes]]);
    const options = { folder, writers: { texts, fonts } };
    expect(await writeAssets([], options)).toEqual({ written: 2, removed: 0, files: 2 });
    expect(new Uint8Array(readFileSync(join(folder, "fonts", "a", "a.woff2")))).toEqual(bytes);
    expect(await writeAssets([], options)).toEqual({ written: 0, removed: 0, files: 2 });
  });

  it("removes what nobody writes any more, but not the folders of other scripts", async () => {
    for (const path of ["r", "pictures", "old/deep"])
      mkdirSync(join(folder, path), { recursive: true });
    for (const path of ["r/button.json", "pictures/button-dark.webp", "old/deep/a.json"])
      writeFileSync(join(folder, path), "");
    expect((await writeAssets([], { folder, writers: { texts } })).removed).toBe(1);
    expect(existsSync(join(folder, "old"))).toBe(false);
    expect(existsSync(join(folder, "r", "button.json"))).toBe(true);
    expect(existsSync(join(folder, "pictures", "button-dark.webp"))).toBe(true);
  });

  it("asks for some pieces alone, and then removes nothing", async () => {
    writeFileSync(join(folder, "old.json"), "");
    const only = new Set(["button"]);
    let asked: ReadonlySet<string> | undefined;
    const code = async (_: unknown, given?: ReadonlySet<string>) => {
      asked = given;
      return new Map<string, string>();
    };
    expect(await writeAssets([], { folder, only, writers: { code } })).toMatchObject({
      removed: 0,
    });
    expect(asked).toBe(only);
  });

  it("stops at a file in another script's folder", async () => {
    const code = async () => new Map([["r/button.json", ""]]);
    await expect(writeAssets([], { folder, writers: { code } })).rejects.toThrow("r/button.json");
  });
});
