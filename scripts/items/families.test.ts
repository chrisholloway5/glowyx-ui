import { describe, expect, it } from "vitest";
import { familyLines, familyNote, readKnown, withFamily } from "./families.ts";
import { loadItems } from "./load.ts";

const known = readKnown(
  JSON.stringify({
    families: { "landing-gym": "landing-local", "cart-page": "cart" },
    trades: { "landing-gym": ["fitness", "local-services"] },
  }),
);
const entry = `export default {
  kind: "block",
  id: "landing-gym",
  category: "website-templates",
  keywords: ["gym"],
} as const satisfies Item;
`;

describe("families.json", () => {
  it("names only families and trades that there are", () => {
    expect(() => readKnown()).not.toThrow();
    expect(() => readKnown('{ "families": { "a": "b" }, "trades": { "a": ["c"] } }')).toThrow(
      /a: there is no family "b"\n.*a: there is no trade "c"/,
    );
  });

  it("agrees with the entries, or they say otherwise on purpose", async () => {
    const all = readKnown();
    const without = (await loadItems()).filter(
      (item) => item.kind === "block" && !item.family && all.families.has(item.id),
    );
    expect(without.map(({ id }) => id)).toEqual([]);
  });
});

describe("withFamily", () => {
  it("adds what the entry lacks, after its category", () => {
    expect(withFamily(entry, { id: "landing-gym" }, known)).toContain(
      '  category: "website-templates",\n  family: "landing-local",\n  trades: ["fitness", "local-services"],\n  keywords',
    );
  });

  it("changes nothing that an entry says already", () => {
    const own = { id: "landing-gym", family: "landing-care" } as const;
    expect(withFamily(entry, own, known)).not.toContain("landing-local");
    expect(withFamily(entry, { ...own, trades: [] }, known)).toBeUndefined();
    expect(withFamily(entry, { id: "unknown" }, known)).toBeUndefined();
  });

  it("stops at an entry it can't read", () => {
    expect(() => withFamily("export default {}", { id: "cart-page" }, known)).toThrow("cart-page");
  });
});

it("gives the lines for a new entry, and a note for a template without a family", () => {
  expect(familyLines("cart-page", known)).toEqual(['family: "cart",']);
  expect(familyLines("unknown", known)).toEqual([]);
  expect(familyNote({ id: "x" })).toContain("has no family");
  expect(familyNote({ id: "x", family: "cart" })).toBeUndefined();
});
