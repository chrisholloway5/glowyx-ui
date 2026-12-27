import { describe, expect, it } from "vitest";
import { slugify } from "./slugify.js";

describe("slugify", () => {
  it.each([
    ["en", "10 Reasons to Learn C, Today!", "10-reasons-to-learn-c-today"],
    ["de", "Über die Größe der Bäche", "ueber-die-groesse-der-baeche"],
    ["da", "Æblegrød på Ærø", "aeblegroed-paa-aeroe"],
    ["nb-NO", "Blåbærsyltetøy", "blaabaersyltetoey"],
    ["sv", "Räksmörgås på ön", "raksmorgas-pa-on"],
    ["fr", "L’été à la plage : où aller ?", "l-ete-a-la-plage-ou-aller"],
    ["es", "¿Qué hacer mañana?", "que-hacer-manana"],
    ["pl", "Zażółć gęślą jaźń", "zazolc-gesla-jazn"],
    ["tr", "İstanbul’da IŞIK", "istanbulda-isik"],
    ["vi", "Đường phố Hà Nội", "duong-pho-ha-noi"],
    ["ru", "Йод и ёлка", "йод-и-ёлка"],
    ["el", "Η Αθήνα ΣΗΜΕΡΑ", "η-αθήνα-σημερα"],
    ["ja", "東京の「ガイド」２０２６", "東京の-ガイド-2026"],
    ["ar", "مرحبا بالعالم!", "مرحبا-بالعالم"],
    ["hi", "हिन्दी में पढ़ें", "हिन्दी-में-पढ़ें".normalize("NFC")],
    ["ko", "서울 여행", "서울-여행"],
  ])("%s: %s", (locale, text, slug) => {
    expect(slugify(text, { locale })).toBe(slug);
    // The same letters, taken apart, as a Mac's file names have them.
    expect(slugify(text.normalize("NFD"), { locale })).toBe(slug);
    expect(slugify(slug, { locale })).toBe(slug);
  });

  it("knows no language of its own", () => {
    expect(slugify("Größe ändern")).toBe("grosse-andern");
    expect(slugify("Größe ändern", { locale: ["de-AT", "en"] })).toBe("groesse-aendern");
    expect(slugify("Größe ändern", { locale: "de_DE" })).toBe("groesse-aendern");
    expect(slugify("Größe ändern", { locale: new Intl.Locale("de") })).toBe("groesse-aendern");
    expect(slugify("L'été")).toBe("lete");
  });

  it("lets an apostrophe go and makes one separator of several signs", () => {
    expect(slugify("Don't panic")).toBe("dont-panic");
    expect(slugify("  -- Rock ’n’ Roll … & more?! ")).toBe("rock-n-roll-more");
    expect(slugify("Acme™ Pro®")).toBe("acme-pro");
    expect(slugify("snake_case/path.txt")).toBe("snake-case-path-txt");
    expect(slugify("in\u00advisible\u200b")).toBe("invisible");
  });

  it("gives an empty text for one of signs only", () => {
    for (const text of ["", "   ", "?!", "🎉❤️", "´¨", "—"]) expect(slugify(text)).toBe("");
    expect(slugify("Party 🎉 time ❤️")).toBe("party-time");
    expect(slugify("Step 1️⃣ of 3")).toBe("step-1-of-3");
  });

  it("takes another separator, or none", () => {
    expect(slugify("Two small words", { separator: "_" })).toBe("two_small_words");
    expect(slugify("Two small words", { separator: "" })).toBe("twosmallwords");
  });

  it("writes words for signs, and letters for letters", () => {
    const replace = { "&": "and", "€": "euro", "C++": "cpp", ж: "zh", ".": "" };
    expect(slugify("R&D for 5€", { replace })).toBe("r-and-d-for-5-euro");
    expect(slugify("c++ и ЖУК.js", { replace })).toBe("cpp-и-zhукjs");
    expect(slugify("Cost: $1", { replace: { $: "dollar" } })).toBe("cost-dollar-1");
  });

  it("keeps the signs it is told to, with any flags", () => {
    expect(slugify("Version 1.2.3 (beta)", { keep: /[.]/g })).toBe("version-1.2.3-beta");
    expect(slugify("Docs / Intro", { keep: /\//y })).toBe("docs-/-intro");
    expect(slugify("don't", { keep: /'/ })).toBe("don't");
  });

  it("cuts at a word if one ends in the last third", () => {
    const cut = (text: string, maxLength: number) => {
      const slug = slugify(text, { maxLength });
      expect(slugify(slug, { maxLength })).toBe(slug);
      expect([...slug].length).toBeLessThanOrEqual(maxLength);
      return slug;
    };
    expect(cut("How to bake bread at home", 17)).toBe("how-to-bake-bread");
    expect(cut("How to bake bread at home", 16)).toBe("how-to-bake");
    expect(cut("A Donaudampfschifffahrtsgesellschaft", 12)).toBe("a-donaudampf");
    expect(cut("Donaudampfschifffahrt", 5)).toBe("donau");
    expect(cut("Aaaaa bbb", 6)).toBe("aaaaa");
    expect(cut("words", 0)).toBe("");
  });

  it("cuts no letter in two", () => {
    expect(slugify("𠮷野家", { maxLength: 1 })).toBe("𠮷");
    expect(slugify("हिन्दी", { maxLength: 1 })).toBe("");
    expect(slugify("हिन्दी", { maxLength: 2 })).toBe("हि");
  });
});
