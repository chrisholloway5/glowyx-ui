import { readFileSync } from "node:fs";
import { join } from "node:path";
import { brotliCompressSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { type EmojiEntry, emojiEn } from "./emoji-en.js";

const { emoji, groups, version } = emojiEn;

const find = (char: string): EmojiEntry => {
  const entry = emoji.find((one) => one[0] === char);
  if (!entry) throw new Error(`${char} is missing`);
  return entry;
};

/** As the comment of EmojiEntry says it. */
const inTone = (char: string, tone: string) =>
  char.replace(/(\p{Emoji_Modifier_Base})\uFE0F?/gu, (all, person: string, at: number) =>
    person === "🤝" && at > 0 ? all : person + tone,
  );

describe("emojiEn", () => {
  it("has every emoji of its version once, each with a name and a group", () => {
    expect(version).toMatch(/^\d+\.\d+$/);
    expect(emoji.length).toBeGreaterThanOrEqual(1923);
    expect(new Set(emoji.map(([char]) => char)).size).toBe(emoji.length);
    expect(emoji.filter(([char, name]) => !char || !name.trim())).toEqual([]);
    expect(emoji.filter(([, , , group]) => !groups[group])).toEqual([]);
  });

  it("keeps the groups in order, and none is empty", () => {
    const seen = emoji.map(([, , , group]) => group);
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    expect(new Set(seen).size).toBe(groups.length);
    expect(groups.map(({ label }) => label)).toEqual([
      "Smileys and emotion",
      "People and body",
      "Animals and nature",
      "Food and drink",
      "Travel and places",
      "Activities",
      "Objects",
      "Symbols",
      "Flags",
    ]);
    expect(groups.every(({ id }) => /^[a-z]+(-[a-z]+)*$/.test(id))).toBe(true);
  });

  it("says CLDR's short names, with every sign as people write it", () => {
    expect(find("😀")[1]).toBe("grinning face");
    expect(find("🇹🇹")[1]).toBe("flag: Trinidad & Tobago");
    expect(find("🇨🇮")[1]).toBe("flag: Côte d’Ivoire");
    expect(emoji.filter((one) => /&\w+;|[|`]/.test(one.join(" ")))).toEqual([]);
  });

  it("has the other words, each once and none that the name has", () => {
    expect(find("🎉")[2].split(",")).toContain("celebrate");
    // CLDR writes both "Liberty" and "liberty" there, and its name has them.
    expect(find("🗽")[2].toLowerCase()).not.toContain("liberty");
    for (const [char, , words] of emoji) {
      const each = words.toLowerCase().split(",");
      expect(new Set(each).size, char).toBe(each.length);
    }
  });

  it("keeps a skin tone as a flag, and what is joined in one piece", () => {
    expect(emoji.filter(([char]) => /[\u{1F3FB}-\u{1F3FF}]/u.test(char))).toEqual([]);
    expect(find("👋")[4]).toBe(1);
    expect(find("😀")[4]).toBe(0);
    expect(find("👨‍👩‍👧‍👦")[1]).toBe("family: man, woman, girl, boy");
    expect(find("👨‍👩‍👧‍👦")[4]).toBe(0);
  });

  it("puts a tone where Unicode has it", () => {
    const toned = emoji.filter((one) => one[4] === 1).map(([char]) => char);
    // biome-ignore lint/complexity/useRegexLiterals: TypeScript compiles to a language without this flag
    const known = new RegExp("^\\p{RGI_Emoji}$", "v");
    // Node may know an older version of Emoji than the data.
    const missing = toned.filter((char) => known.test(char) && !known.test(inTone(char, "🏽")));
    expect(toned.length).toBeGreaterThan(300);
    expect(missing).toEqual([]);
    expect(inTone("🧑‍🤝‍🧑", "🏽")).toBe("🧑🏽‍🤝‍🧑🏽");
    expect(inTone("🕵️‍♀️", "🏽")).toBe("🕵🏽‍♀️");
  });

  const read = (path: string) => readFileSync(join(import.meta.dirname, path), "utf8");

  it("weighs less than 30 KB on the way to the browser", () => {
    expect(brotliCompressSync(read("emoji-en.ts")).length).toBeLessThan(30_000);
  });

  it("has Unicode's licence in the built file too", () => {
    expect(read("emoji-en.ts")).toMatch(/^\/\*!\n[^/]*UNICODE LICENSE V3/);
  });

  it("isn't in the main entry", () => {
    expect(read("../index.ts")).not.toContain("emoji-en");
  });
});
