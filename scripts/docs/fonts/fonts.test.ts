import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { brotliCompressSync } from "node:zlib";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { FontItem } from "../../../apps/docs/src/content/item.ts";
import { inKb } from "../../../apps/docs/src/site/fonts/facts.ts";
import {
  hasSign,
  missingSigns,
  readSigns,
  signsOf,
  writeSigns,
} from "../../../apps/docs/src/site/fonts/signs.ts";
import {
  LINE,
  ownTexts,
  passages,
  specimens,
} from "../../../apps/docs/src/site/fonts/specimens.ts";
import { loadItems } from "../../items/load.ts";
import { pairingRules, partsOf, readFontFiles, sheetsOf, shown } from "../assets/fonts.ts";
import { faceRule, facesIn, isFor, withoutRange } from "./faces.ts";
import { filesInTar, openPackage } from "./package.ts";
import { pointsIn } from "./woff2.ts";

const fonts = (await loadItems()).filter((item) => item.kind === "font");
const families = fonts.filter(({ pairing }) => !pairing);
const known = readFontFiles();
const rowOf = ({ font }: FontItem) => known[font.dependency];

describe("signs", () => {
  it("come back from their text as they were", () => {
    const signs = signsOf([0x20, 0x21, 0x22, 0x41, 0x1f600, 0x5b57]);
    expect(signs).toEqual([
      [0x20, 0x22],
      [0x41, 0x41],
      [0x5b57, 0x5b57],
      [0x1f600, 0x1f600],
    ]);
    expect(readSigns(writeSigns(signs))).toEqual(signs);
    expect(readSigns(writeSigns([]))).toEqual([]);
    expect([0x20, 0x22, 0x41, 0x1f600].every((point) => hasSign(signs, point))).toBe(true);
    expect([0x1f, 0x23, 0x40, 0x1f601].some((point) => hasSign(signs, point))).toBe(false);
  });

  it("that a font lacks are named once, and spaces, joiners and loose accents aren't", () => {
    const latin = signsOf([..."aeé"].map((sign) => sign.codePointAt(0) as number));
    expect(missingSigns(latin, "a жe\u0301ж\n\u200dя")).toEqual(["ж", "я"]);
  });
});

/** A woff2 file with nothing but a cmap table. */
function madeUpFont(table: Buffer): Buffer {
  const head = Buffer.alloc(12);
  head.writeUInt16BE(1, 2);
  head.writeUInt16BE(3, 4);
  head.writeUInt32BE(12, 8);
  const cmap = Buffer.concat([head, table]);
  // Before it stands a table of three bytes that nobody asks for: flags 1, "head".
  const packed = brotliCompressSync(Buffer.concat([Buffer.from([1, 2, 3]), cmap]));
  const file = Buffer.alloc(48);
  file.write("wOF2", 0, "latin1");
  file.writeUInt16BE(2, 12);
  file.writeUInt32BE(packed.length, 20);
  return Buffer.concat([file, Buffer.from([1, 3, 0, cmap.length]), packed]);
}

it("reads from a font file which signs it draws, in segments and in groups", () => {
  // Two segments: A to C, and the last one that every table has. B leads to no drawing.
  const segments = Buffer.from(
    [4, 40, 0, 4, 4, 1, 0, 0x43, 0xffff, 0, 0x41, 0xffff, 0, 1, 4, 0, 7, 0, 9].flatMap((word) => [
      word >> 8,
      word & 0xff,
    ]),
  );
  expect([...pointsIn(madeUpFont(segments))]).toEqual([0x41, 0x43]);

  const groups = Buffer.alloc(28);
  groups.writeUInt16BE(12, 0);
  groups.writeUInt32BE(1, 12);
  groups.writeUInt32BE(0x1f600, 16);
  groups.writeUInt32BE(0x1f602, 20);
  groups.writeUInt32BE(5, 24);
  expect([...pointsIn(madeUpFont(groups))]).toEqual([0x1f600, 0x1f601, 0x1f602]);
});

describe("a stylesheet of Fontsource", () => {
  const [face] = facesIn(`/* one */
@font-face {
  font-family: 'Inter Variable';
  font-style: normal;
  font-display: swap;
  font-weight: 100 900;
  src: url(./files/inter-greek.woff2) format('woff2-variations'), url(./files/inter-greek.woff) format('woff');
  unicode-range: U+0370-03FF, U+1F600;
}`);
  if (!face) throw new Error("No face");

  it("gives its files, and when a browser asks for each", () => {
    expect(face.file).toBe("inter-greek.woff2");
    expect(isFor(face, "αβγ")).toBe(true);
    expect(isFor(face, "abc 😀")).toBe(true);
    expect(isFor(face, "abc")).toBe(false);
    expect(isFor(withoutRange(face), "abc")).toBe(true);
  });

  it("is written with our own address", () => {
    const start =
      '@font-face{font-family:"X";font-display:swap;src:url("/base/fonts/x/inter-greek.woff2") format("woff2");font-style:normal;font-weight:100 900';
    expect(faceRule("X", "/base/fonts/x", face)).toBe(
      `${start};unicode-range:U+0370-03FF,U+1F600}`,
    );
    expect(faceRule("X", "/base/fonts/x", withoutRange(face))).toBe(`${start}}`);
  });
});

describe("a package", () => {
  const cache = mkdtempSync(join(tmpdir(), "glowyx-fonts-"));
  afterAll(() => {
    vi.unstubAllGlobals();
    rmSync(cache, { recursive: true, force: true });
  });

  it("is a tar file, whose files are read by name", () => {
    const head = (name: string, size: number, type = "0") => {
      const block = Buffer.alloc(512);
      block.write(name, 0);
      block.write(size.toString(8).padStart(11, "0"), 124);
      block.write(type, 156);
      return block;
    };
    const body = Buffer.alloc(512);
    body.write("hello");
    const tar = Buffer.concat([
      head("package/files/", 0, "5"),
      head("package/files/a.txt", 5),
      body,
      Buffer.alloc(1024),
    ]);
    expect([...filesInTar(tar)].map(([name, file]) => [name, file.toString()])).toEqual([
      ["files/a.txt", "hello"],
    ]);
  });

  it("comes to an end when a size in it is below 0", () => {
    const head = Buffer.alloc(512);
    head.write("package/a.txt", 0);
    head.write("-1000", 124);
    expect(filesInTar(head).get("a.txt")).toHaveLength(0);
  });

  it("that isn't the one we named is refused, and nothing of it is kept", async () => {
    vi.stubGlobal("fetch", async () => new Response("something else"));
    const open = openPackage(
      "@fontsource/x",
      { version: "1.0.0", integrity: "sha512-AAAA" },
      cache,
    );
    await expect(open("400.css")).rejects.toThrow(/isn't the package/);
    expect(readdirSync(cache)).toEqual([]);
  });
});

describe("font-files.json", () => {
  it("has every font that has an entry, and no other", () => {
    const missing = families.filter((item) => !rowOf(item)).map(({ id }) => id);
    expect(
      missing,
      `Run: node scripts/docs/write-assets.ts ${missing.join(" ")}\nand commit scripts/docs/font-files.json`,
    ).toEqual([]);
    expect(Object.keys(known).sort()).toEqual(
      [...new Set(families.map(({ font }) => font.dependency))].sort(),
    );
  });

  it("keeps all files together under 90 MB", () => {
    const sizes = Object.values(known).flatMap(({ files, axes, italic }) => [
      ...Object.values(files),
      ...Object.values(axes ?? {}),
      ...Object.values(italic ?? {}),
    ]);
    expect(sizes.length).toBeGreaterThan(families.length);
    expect(sizes.reduce((sum, size) => sum + size, 0)).toBeLessThan(90e6);
  });

  it("names a file for each weight of an entry, and its Latin letters weigh what the entry says", () => {
    for (const item of families) {
      const files = Object.entries(rowOf(item)?.files ?? {});
      for (const weight of item.font.weights ?? [])
        expect(
          files.some(([name]) => name.includes(`-${weight}-`)),
          `${item.id} ${weight}`,
        ).toBe(true);
      const latin = files.filter(([name]) => /-(?:latin|fallback)-(?!ext)/.test(name));
      const [, bytes = 0] = latin.find(([name]) => name.includes("-400-")) ?? latin[0] ?? [];
      expect(item.about?.latinKb, item.id).toBe(inKb(bytes));
    }
  });

  it("has italics for every font whose entry says so, and for no other", () => {
    for (const item of families) {
      const files = Object.keys(rowOf(item)?.italic ?? {});
      expect(files.length > 0, item.id).toBe(item.about?.italic ?? false);
      for (const name of files) expect(name).toMatch(/-latin-.*italic\.woff2$/);
    }
  });

  it("weighs the letters of every other script than Latin", () => {
    for (const item of families)
      expect((rowOf(item)?.own ?? 0) > 0, item.id).toBe(item.about?.scripts[0] !== "Latin");
  });

  it("shows every font in words that it can write", () => {
    for (const item of families) {
      const signs = readSigns(rowOf(item)?.signs ?? "");
      const [script = ""] = item.about?.scripts ?? [];
      const passage = item.about ? passages[item.about.class] : undefined;
      const text = `${LINE}${passage?.title}${passage?.text}${ownTexts(item)}`;
      expect(missingSigns(signs, text), item.id).toEqual([]);
      expect(script === "Latin" || script in specimens, `No text for ${script}`).toBe(true);
    }
  });

  // Google names a script also for a font that has only its accents or its digits.
  it("can write every script that an entry names", () => {
    // The specimen is in Ukrainian, for which some Cyrillic fonts lack a letter.
    const texts: Readonly<Record<string, { text: string }>> = {
      ...specimens,
      Cyrillic: { text: "Все люди рождаются свободными" },
    };
    // Of a font in a hundred files the site has only those for its own text.
    const whole = families.filter(({ about }) => !about?.sliced);
    const wrong = whole.flatMap((item) => {
      const signs = readSigns(rowOf(item)?.signs ?? "");
      return (item.about?.scripts ?? []).flatMap((script) => {
        const missing = missingSigns(signs, texts[script]?.text ?? "");
        return missing.length > 0 ? [`${item.id}: ${script} without ${missing.join("")}`] : [];
      });
    });
    expect(wrong).toEqual([]);
  });
});

it("asks for one stylesheet of a variable font, and for one of each weight of another", () => {
  const byId = new Map(fonts.map((font) => [font.id, font]));
  expect(sheetsOf(byId.get("font-inter") as FontItem)).toEqual(["index.css"]);
  expect(sheetsOf(byId.get("font-lato") as FontItem)).toEqual(["400.css", "700.css"]);
});

it("takes a font as Google serves it, and never two files for the same signs", () => {
  const face = (subset: string, range: string) =>
    facesIn(`@font-face {
  font-weight: 100 400;
  src: url(./files/x-${subset}-wght-normal.woff2) format('woff2-variations');
  unicode-range: ${range};
}`);
  const [latin, extra] = [face("latin", "U+0041-005A"), face("extra", "U+2190")];
  const font = (id: string) => fonts.find((item) => item.id === id) as FontItem;
  expect(shown(font("font-inter"), [...latin, ...extra])).toEqual(latin);
  expect(shown(font("font-playwrite-gb-s"), [...latin, ...extra])).toEqual([...latin, ...extra]);
  expect(shown(font("font-playwrite-us-modern"), latin)).toEqual(latin.map(withoutRange));
});

it("puts every pairing on the site with the names that its fonts' files have", () => {
  const byId = new Map(fonts.map((font) => [font.id, font]));
  for (const item of fonts.filter(({ pairing }) => pairing)) {
    const rules = pairingRules(item, byId);
    for (const id of partsOf(item)) {
      const font = byId.get(id)?.font;
      const name = `${font?.family}${font?.weights ? "" : " Variable"}`;
      expect(rules, item.id).toContain(`"${name}"`);
    }
  }
});
