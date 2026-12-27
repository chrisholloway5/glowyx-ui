import { expect, it } from "vitest";
import { searchProblems } from "./search-links.ts";

it("finds a result whose page or section isn't there", async () => {
  const site: Record<string, string> = {
    "search/components.json": JSON.stringify([
      ["card", "Card", "", "", ""],
      ["gone", "Gone", "", "", ""],
    ]),
    "search/parts.json": JSON.stringify({ card: ["ip", "Card:size", "", [["sizes", "Sizes"]]] }),
    "search/pages.json": JSON.stringify([
      ["/docs/dark-mode/", "Dark mode", "", "Guide", ""],
      ["/docs/helpers/#cron", "Cron", "parseCron", "Helper functions", ""],
      ["/docs/helpers/#gone", "Gone", "", "Helper functions", ""],
    ]),
    "docs/components/card/index.html": '<h2 id="installation">Installation</h2><h3 id="sizes">',
    "docs/dark-mode/index.html": "",
    "docs/helpers/index.html": '<li data-piece="cron" id="cron">',
  };
  const read = async (path: string) => {
    const text = site[path] ?? (path.startsWith("search/") ? "[]" : undefined);
    if (text === undefined) throw new Error(path);
    return text;
  };
  expect(await searchProblems("", read)).toEqual([
    "search: /docs/components/card/ has no #props",
    'search: "Gone" leads to /docs/components/gone/, which isn\'t there',
    "search: /docs/helpers/ has no #gone",
  ]);
});
