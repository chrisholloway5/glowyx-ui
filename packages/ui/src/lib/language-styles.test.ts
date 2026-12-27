import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { joinsLetters, needsLineRoom } from "./language-styles.js";

// jsdom replaces the global URL, which node:fs rejects, so read by directory path.
const sheet = readFileSync(
  join(import.meta.dirname, "..", "styles", "language-styles.css"),
  "utf8",
);
const css = sheet.replace(/\/\*[\s\S]*?\*\//g, "");

/** Each rule of the layer: its selector, and what it says. */
const rules = [...css.slice(css.indexOf("{") + 1).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(
  ([, selector = "", body = ""]) => ({
    selector: selector.trim(),
    values: new Map(
      body
        .split(";")
        .map((line) => line.split(/:(.*)/s).map((part) => part.trim()))
        .filter(([name]) => name)
        .map(([name = "", value = ""]) => [name, value] as const),
    ),
  }),
);

/** What the stylesheet gives an element in this language: of rules without weight the last one wins. */
function styled(lang: string, name: string): string | undefined {
  const element = document.createElement("p");
  element.lang = lang;
  document.body.append(element);
  const found = rules.filter(
    ({ selector, values }) => values.has(name) && element.matches(selector),
  );
  element.remove();
  return found.at(-1)?.values.get(name);
}

const tags = (
  "en en-GB el ru de nl tr he he-IL yi ar ar-EG ar-MA arz ary fa prs ps ckb sd ug ur ur-PK ks pnb " +
  "hi hi-IN mr ne sa mai bho kok bn as pa pa-IN gu or ta te kn ml si th lo km my bo dz " +
  "zh zh-Hans zh-Hant-TW yue ja ja-JP ko ko-KR " +
  "hi-Latn ja-Latn-hepburn ur-Latn zh-Latn-pinyin sd-Deva ks-Deva ks-Arab pa-Arab pa-Arab-PK az-Arab az-Cyrl " +
  "sr-Latn ku-Arab ur-Aran hi-latn yi-Latn"
).split(" ");

describe("language-styles.css", () => {
  it.each(tags)("%s: says the same as the functions", (lang) => {
    expect(Number(styled(lang, "--glowyx-text-leading-extra"))).toBe(needsLineRoom(lang));
    expect(styled(lang, "--glowyx-text-tracking")).toBe(joinsLetters(lang) ? "0" : "1");
  });

  it("leaves the room in a Vietnamese headline to the headline, and gives other texts none", () => {
    for (const lang of ["vi", "vi-VN"]) {
      expect(styled(lang, "--glowyx-text-leading-extra")).toBe("initial");
      expect(needsLineRoom(lang)).toBe(0);
      expect(styled(lang, "--glowyx-text-tracking")).toBe("1");
    }
  });

  it("has no rule with a weight of its own, so that every class of the app wins", () => {
    expect(rules.length).toBeGreaterThan(20);
    for (const { selector } of rules)
      expect(selector).toMatch(/^(:where\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))+$/);
    expect(css.trim()).toMatch(/^@layer theme \{/);
  });

  it("stresses with dots in Chinese and Japanese, with weight where a slant is foreign, else with a slant", () => {
    const emphasis = (lang: string) => [
      styled(lang, "--glowyx-text-slant"),
      styled(lang, "--glowyx-text-emphasis"),
      styled(lang, "--glowyx-text-emphasis-weight"),
    ];
    for (const lang of ["ja", "zh-Hant"]) {
      expect(emphasis(lang)).toEqual(["normal", "filled dot", "inherit"]);
    }
    for (const lang of ["ar", "he", "ur", "ko"]) {
      expect(emphasis(lang)).toEqual(["normal", "none", "bolder"]);
    }
    for (const lang of ["en", "hi", "th", "ja-Latn", "ru"]) {
      expect(emphasis(lang)).toEqual(["italic", "none", "inherit"]);
    }
  });

  it("numbers lists with the digits of the language and country", () => {
    const digits = (lang: string) => styled(lang, "--glowyx-text-digits");
    expect(["ar-EG", "ar-SA", "ckb"].map(digits)).toEqual(Array(3).fill("arabic-indic"));
    expect(["ar", "ar-MA", "ar-AE", "ary", "ur", "hi", "ja", "en"].map(digits)).toEqual(
      Array(8).fill("decimal"),
    );
    expect(["fa", "ne", "bn"].map(digits)).toEqual(["persian", "devanagari", "bengali"]);
  });

  it("leaves hyphens to the languages with long words", () => {
    expect(
      ["de-AT", "fi", "en", "ja"].map((lang) => styled(lang, "--glowyx-text-hyphens")),
    ).toEqual(["auto", "auto", "manual", "manual"]);
  });
});

describe("needsLineRoom and joinsLetters", () => {
  it("know a script by its language, or by its own name in the tag", () => {
    expect(["ar", "he", "hi", "ur", "zh", "en"].map(needsLineRoom)).toEqual([
      0.15, 0.05, 0.2, 0.7, 0.1, 0,
    ]);
    expect(needsLineRoom("hi-Latn")).toBe(0);
    expect(needsLineRoom("PA-arab-PK")).toBe(0.7);
    expect(joinsLetters("fa-IR")).toBe(true);
    expect(joinsLetters("he")).toBe(false);
    expect(joinsLetters("ja")).toBe(false);
  });

  it("take no language, an unknown one and nonsense for Latin", () => {
    for (const lang of [undefined, null, "", "und", "x-klingon", "constructor", "-"]) {
      expect(needsLineRoom(lang)).toBe(0);
      expect(joinsLetters(lang)).toBe(false);
    }
  });
});
