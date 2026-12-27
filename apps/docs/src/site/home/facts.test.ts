import { describe, expect, it, vi } from "vitest";
import { hasPage, isDrawn, itemHref, kinds, themeSort } from "../../content/kinds.ts";
import { allPages } from "../../content/pages.ts";
import { items } from "../../lists/items.ts";
import { ACROSS, categoryHref, facts, inDigits, isThere, npm, pick, wall } from "./facts.ts";

const of = (kind: string) => items.filter((item) => item.kind === kind);
const paths = new Set<string>(allPages(items).map(({ path }) => path));
const drawn = items.filter(isDrawn);

describe("the front page's numbers", () => {
  it("counts what the pages they lead to list", () => {
    const said = Object.fromEntries(facts.map(({ several, count }) => [several, count]));
    expect(said).toMatchObject({
      charts: of("chart").length,
      effects: of("effect").length,
      sections: of("block").length,
      templates: of("template").length,
      hooks: of("hook").length,
      themes: of("theme").filter(({ id }) => themeSort(id) === "theme").length,
      fonts: of("font").filter((item) => !("pairing" in item)).length,
    });
  });

  it("leads to pages of the site only", () => {
    const wrong = facts.filter(({ href }) => !paths.has(href.replace(/[?#].*$/, "")));
    expect(wrong).toEqual([]);
  });

  it("sorts every component into those that npm has and the newest", () => {
    const components = items.filter(
      (item) => hasPage(item) && kinds[item.kind].page === "components",
    );
    expect(npm.published + npm.newest).toBe(components.length);
  });

  it("speaks of no version and no newest ones before npm has the first release", async () => {
    vi.stubEnv("NPM_VERSION", "0.0.0");
    vi.stubEnv("NPM_EXPORTS", ".");
    vi.resetModules();
    const before = await import("./facts.ts");
    expect(before.npm).toMatchObject({ released: false, newest: 0 });
    vi.stubEnv("NPM_VERSION", "0.1.0");
    vi.stubEnv("NPM_EXPORTS", "./button ./dialog");
    vi.resetModules();
    const after = await import("./facts.ts");
    expect(after.npm).toMatchObject({ released: true, published: 2, newest: drawn.length - 2 });
    vi.unstubAllEnvs();
  });

  it("writes thousands with a comma", () => {
    expect(inDigits(1245)).toBe("1,245");
  });
});

describe("the wall", () => {
  it("has a row for every category of drawn pieces, and counts all of them", () => {
    expect(new Set(wall.map(({ id }) => id))).toEqual(
      new Set(drawn.map(({ category }) => category)),
    );
    expect(wall.reduce((sum, { count }) => sum + count, 0)).toBe(drawn.length);
  });

  it("begins with the charts, which are live and wear the visitor's colour", () => {
    expect(wall[0]?.id).toBe("charts");
    expect(wall[0]?.pieces.slice(0, 3).map(({ id }) => id)).toEqual([
      "line-chart",
      "donut-chart",
      "bar-chart",
    ]);
  });

  it("shows each piece once, six to a row where there are six", () => {
    for (const { count, pieces } of wall) expect(pieces).toHaveLength(Math.min(count, ACROSS));
    const shown = wall.flatMap(({ pieces }) => pieces.map(({ id }) => id));
    expect(new Set(shown).size).toBe(shown.length);
  });

  it("holds pieces whose pages are where wall-pieces.tsx links to", () => {
    for (const item of wall.flatMap(({ pieces }) => pieces))
      expect(itemHref(item)).toBe(`/docs/components/${item.id}/`);
  });
});

describe("where a link leads", () => {
  it("knows a page by its address without what follows it", () => {
    expect(isThere("/docs/components/?kind=effect")).toBe(true);
    expect(isThere("/docs/components/#charts")).toBe(true);
    expect(isThere("/nowhere/")).toBe(false);
  });

  it("leads to a category's place in the list until it has a page", () => {
    expect(["/docs/categories/charts/", "/docs/components/#charts"]).toContain(
      categoryHref("charts"),
    );
  });
});

describe("pick", () => {
  it("takes the wanted ones that exist first, then others, each once", () => {
    const others = [{ id: "dialog" }, { id: "button" }, { id: "tabs" }];
    expect(pick(["no-such-piece", "button"], others, 3)).toEqual(["button", "dialog", "tabs"]);
    expect(pick(["button", "dialog"], others, 1)).toEqual(["button"]);
  });
});
