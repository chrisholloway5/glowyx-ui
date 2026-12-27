import { describe, expect, it } from "vitest";
import { functionsOf, isHelper } from "../content/helpers.ts";
import { hasPage, isDrawn, itemHref } from "../content/kinds.ts";
import { doors, guides, nav } from "../generated/nav";
import { items } from "../lists/items.ts";
import { mainLinks } from "./main-links";
import { categoryAt, mainLinkAt, type NavCategory, neighbours } from "./nav";

const charts: NavCategory = {
  id: "charts",
  title: "Charts",
  all: ["categories/charts/", "Both charts"],
  pages: [
    ["components/line-chart/", "Line Chart"],
    ["components/pie-chart/", "Pie Chart"],
  ],
};
const ai: NavCategory = {
  id: "ai",
  title: "Chat and AI",
  all: ["categories/ai/", "The one chat and AI component"],
  pages: [["components/chat/", "Chat"]],
};

describe("where a page belongs", () => {
  it("is the category of a piece, and of the page with all its pieces", () => {
    expect(categoryAt([charts, ai], "/docs/components/pie-chart/")).toBe("charts");
    expect(categoryAt([charts, ai], "/docs/categories/ai/")).toBe("ai");
    // As a host answers it.
    expect(categoryAt([charts, ai], "/docs/components/chat")).toBe("ai");
    expect(categoryAt([charts, ai], "/docs/components/")).toBeUndefined();
  });

  it("goes from category to category, and never from the last chart to a chat", () => {
    expect(neighbours([], [charts, ai], "/docs/categories/charts/")).toEqual({
      previous: undefined,
      next: ["categories/ai/", "Chat and AI"],
    });
    expect(neighbours([], [charts, ai], "/docs/components/pie-chart/").next).toBeUndefined();
  });

  it("is one link of the header for every page there is", () => {
    const at = (path: string) => mainLinkAt(mainLinks, path);
    expect(at("/")).toBeUndefined();
    expect(at("/docs/categories/forms/")).toBe("/docs/components/");
    expect(at("/docs/hooks/use-hotkey/")).toBe("/docs/components/");
    expect(at("/docs/fonts/inter/")).toBe("/docs/themes/");
    expect(at("/docs/getting-started")).toBe("/docs/getting-started/");
    expect(at("/docs/registry/")).toBe("/docs/getting-started/");
    expect(at("/changelog/0-2-0/")).toBe("/docs/getting-started/");
    expect(at("/blocks/")).toBe("/docs/templates/");
    expect(at("/docs/templates/software-site/")).toBe("/docs/templates/");
    expect(at("/docs-of-others/")).toBeUndefined();
  });
});

describe("the list that the sidebar gets", () => {
  it("has every piece under its own title and address", () => {
    const listed = new Map(nav.flatMap(({ pages }) => pages));
    const pieces = items.filter(hasPage).filter((item) => isDrawn(item) || item.kind === "hook");
    expect(listed.size).toBe(pieces.length);
    for (const item of pieces)
      expect(listed.get(itemHref(item).replace("/docs/", "")), item.id).toBe(item.title);
  });

  it("names no page twice, and has no empty group", () => {
    const paths = [
      ...guides.map(([path]) => path),
      ...doors.map(([path]) => path),
      ...nav.flatMap(({ all, pages }) => [all[0], ...pages.map(([path]) => path)]),
    ];
    expect(paths.filter((path, i) => paths.indexOf(path) !== i)).toEqual([]);
    expect(nav.filter(({ pages }) => pages.length === 0)).toEqual([]);
    for (const [path, , count] of doors) expect(count, path).toBeGreaterThan(0);
    // As many as their page says: functions, and not the files that they stand in.
    const functions = items.filter(isHelper).flatMap(functionsOf).length;
    expect(doors.find(([path]) => path === "helpers/")?.[2]).toBe(functions);
  });
});
