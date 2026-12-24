import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { type SystemFontName, systemFontStack, systemFonts } from "./system-fonts.js";

// jsdom replaces the global URL, which node:fs rejects, so read by directory path.
const sheet = readFileSync(join(import.meta.dirname, "..", "styles", "system-fonts.css"), "utf8");
const names = Object.keys(systemFonts) as SystemFontName[];

/** What the first rule that names this selector sets a variable to. */
function declared(selector: string, variable: string): string | undefined {
  const [, body = ""] = sheet.slice(sheet.indexOf(`${selector} {`)).split(/[{}]/);
  const [, value] = body.split(`${variable}:`);
  return value?.split(";")[0]?.replace(/\s+/g, " ").trim();
}

describe("the stacks", () => {
  it.each(names)("%s ends in a generic family and quotes names of two words", (name) => {
    const faces = systemFontStack(name).split(", ");
    expect(["sans-serif", "serif", "monospace"]).toContain(faces.at(-1));
    for (const face of faces) expect(face).toMatch(/^(?:"[^"]+"|[\w-]+)$/);
    expect(new Set(faces).size).toBe(faces.length);
  });

  it.each(names)("%s is the same as a class and as a string", (name) => {
    const kind = { sans: "sans", serif: "serif", slab: "serif", mono: "mono" }[
      systemFonts[name].class
    ];
    expect(declared(`.font-stack-${name}`, `--font-${kind}`)).toBe(systemFontStack(name));
    expect(declared(`.font-stack-heading-${name}`, "--glowyx-font-heading")).toBe(
      systemFontStack(name),
    );
  });

  it("name a face for each system", () => {
    for (const name of names) {
      const { faces, id, source } = systemFonts[name];
      expect(Object.keys(faces)).toEqual(["windows", "macos", "ios", "android", "linux"]);
      expect([id, source]).toEqual([`system-${name}`, "system"]);
    }
  });
});

describe("the interface stack in Chinese, Japanese and Korean", () => {
  it.each([
    ["ja", "Hiragino Sans"],
    ["ko-KR", "Apple SD Gothic Neo"],
    ["zh", "PingFang SC"],
    ["zh-Hans-HK", "PingFang SC"],
    ["zh-TW", "PingFang TC"],
    ["zh_Hant", "PingFang TC"],
    ["yue", "PingFang TC"],
  ])("begins with a font for %s", (lang, first) => {
    const stack = systemFontStack("interface", lang);
    expect(stack.startsWith(`"${first}", `)).toBe(true);
    expect(stack.endsWith(systemFontStack("interface"))).toBe(true);
  });

  it("is the same in the stylesheet", () => {
    const flat = sheet.replace(/\s+/g, " ");
    for (const lang of ["ja", "ko", "zh", "zh-Hant"]) {
      expect(flat, lang).toContain(`--font-sans: ${systemFontStack("interface", lang)};`);
    }
  });

  it("changes nothing for other languages, nor for other stacks", () => {
    expect(systemFontStack("interface", "de")).toBe(systemFontStack("interface"));
    expect(systemFontStack("sturdy", "ja")).toBe(systemFontStack("sturdy"));
  });
});
