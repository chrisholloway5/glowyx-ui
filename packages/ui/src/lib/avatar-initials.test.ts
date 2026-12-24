import { afterEach, describe, expect, it, vi } from "vitest";
import { initialsOf } from "./avatar-initials.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("initialsOf", () => {
  it.each([
    ["Ada Lovelace", "AL"],
    ["Ana María López", "AL"],
    ["Madonna", "M"],
    ["jo doyle", "JD"],
    ["Vincent van Gogh", "VG"],
    ["Jean-Luc O'Neil", "JO"],
    ["  Ada \n Lovelace  ", "AL"],
    ["E\u0301lodie Åberg", "\u00c9Å"],
    ["ana.lopez@example.com", "A"],
    ["Studio 54", "S5"],
  ])("gives the first and the last word's letter of %j", (name, initials) => {
    expect(initialsOf(name).normalize("NFC")).toBe(initials);
  });

  it.each([
    ["Ana López (she/her)", "AL"],
    ["“Ada” Lovelace", "AL"],
    ["Smith & Sons", "SS"],
    ["Ana – ", "A"],
    ["Ana López 🌸", "AL"],
    ["(Ada)", "A"],
  ])("passes over what is no part of the name in %j", (name, initials) => {
    expect(initialsOf(name)).toBe(initials);
  });

  it.each([
    ["山田 太郎", "山"],
    ["王小明", "王"],
    ["김민준", "김"],
    ["さくら", "さ"],
  ])("gives the first character of %j", (name, initial) => {
    expect(initialsOf(name)).toBe(initial);
  });

  it("keeps an emoji whole", () => {
    expect(initialsOf("👩‍🚀")).toBe("👩‍🚀");
    expect(initialsOf("🇳🇴 🇸🇪")).toBe("🇳🇴");
  });

  it("keeps two letters of a joined script apart, and Georgian ones as they are", () => {
    expect(initialsOf("محمد أحمد")).toBe("م\u200cأ");
    expect(initialsOf("ნინო ბერიძე")).toBe("ნბ");
  });

  it.each(["", "   ", "—", undefined, null])("gives nothing for %j", (name) => {
    expect(initialsOf(name)).toBe("");
  });

  it("does without Intl.Segmenter, which older browsers lack", () => {
    vi.stubGlobal("Intl", { ...Intl, Segmenter: undefined });
    expect(initialsOf("Ada Lovelace")).toBe("AL");
    expect(initialsOf("🌸")).toBe("🌸");
  });
});
