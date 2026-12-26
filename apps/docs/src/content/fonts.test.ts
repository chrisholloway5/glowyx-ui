import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { loadItems } from "../../../../scripts/items/load.ts";
import type { FontItem } from "./item.ts";

const fonts = (await loadItems()).flatMap((item) => (item.kind === "font" ? [item] : []));
const byId = new Map<string, FontItem>(fonts.map((item) => [item.id, item]));
const pairings = fonts.filter(({ pairing }) => pairing);
const families = fonts.filter(({ pairing }) => !pairing);

/** The families that next/font/google knows, from the list that Next.js brings. */
const google: Record<string, { weights: string[]; styles: string[]; subsets: string[] }> =
  createRequire(import.meta.url)("next/dist/compiled/@next/font/dist/google/font-data.json");

it("describes each font in words of its own", () => {
  const sentences = fonts.map(({ description }) => description);
  expect(new Set(sentences).size).toBe(fonts.length);
  expect(sentences.filter((each) => each.length > 90)).toEqual([]);
});

it("names fonts, weights and subsets that next/font has", () => {
  const wrong = fonts.filter(({ font }) => {
    const known = google[font.import.replaceAll("_", " ")];
    return !(
      known &&
      (font.weights ?? ["variable"]).every((weight) => known.weights.includes(weight)) &&
      font.subsets.every((subset) => known.subsets.includes(subset))
    );
  });
  expect(wrong.map(({ id }) => id)).toEqual([]);
});

it("takes a variable font from the package of variable fonts, and only that", () => {
  const wrong = fonts.filter(
    ({ font }) => font.dependency.startsWith("@fontsource-variable/") === Boolean(font.weights),
  );
  expect(wrong.map(({ id }) => id)).toEqual([]);
});

// Without a selector the CLI sets the whole page in the font, a font for code too: the html element
// gets its class. For the other variables it then sets nothing.
it("says what is set in a font that isn't the page's own", () => {
  const own = ["--font-sans", "--font-serif"];
  const wrong = fonts.filter(({ font }) => own.includes(font.variable) === Boolean(font.selector));
  expect(wrong.map(({ id }) => id)).toEqual([]);
});

describe("a font's facts", () => {
  it("have the whole copyright notice, with the names it keeps for itself", () => {
    const wrong = families.filter(
      ({ about }) =>
        /,$/.test(about?.copyright ?? ",") ||
        /reserved font name/i.test(about?.copyright ?? "") !== (about?.reservedName ?? false),
    );
    expect(wrong.map(({ id }) => id)).toEqual([]);
  });

  it("name the stylesheet with all axes where the weight isn't the only one", () => {
    const wrong = families.filter(
      ({ about }) =>
        Boolean(about?.axesCss) !== Boolean(about?.axes?.some(({ tag }) => tag !== "wght")),
    );
    expect(wrong.map(({ id }) => id)).toEqual([]);
  });

  it("are on the page of every family, and lead to others that are there", () => {
    for (const { id, about, font } of families) {
      expect(about, id).toBeDefined();
      for (const other of about?.goesWith ?? []) {
        expect(byId.has(other.font), `${id}: ${other.font}`).toBe(true);
        expect(other.font).not.toBe(id);
      }
      expect(about?.italic ?? false, id).toBe(
        google[font.import.replaceAll("_", " ")]?.styles.includes("italic"),
      );
    }
  });
});

describe("a pairing", () => {
  it("brings its headings' font itself and the others with it", () => {
    expect(pairings.length).toBeGreaterThan(0);
    for (const { id, font, needs, pairing } of pairings) {
      if (!pairing) continue;
      const { heading, ...others } = pairing;
      expect(byId.get(heading)?.font.family, id).toBe(font.family);
      expect(font.variable, id).toBe("--font-heading");
      expect([...(needs ?? [])].sort(), id).toEqual(Object.values(others).sort());
    }
  });

  it("sets the text and the code in different variables", () => {
    for (const { id, pairing } of pairings) {
      expect(byId.get(pairing?.mono ?? "")?.font.variable, id).toBe("--font-mono");
      expect(byId.get(pairing?.body ?? "")?.font.variable, id).toMatch(/^--font-(sans|serif)$/);
    }
  });
});
