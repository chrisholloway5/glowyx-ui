import { describe, expect, it } from "vitest";
import type { Item } from "../../../apps/docs/src/content/item.ts";
import { allPages } from "../../../apps/docs/src/content/pages.ts";
import { countOf } from "../../../apps/docs/src/site/variables/rows.ts";
import { loadItems } from "../../items/load.ts";
import { variableRows } from "../../items/variables.ts";
import { variablePages, variablesByPart } from "./variables.ts";

const all = await loadItems();
const groups = variablesByPart(all);
const files = variablePages(all);

describe("variablesByPart", () => {
  it("holds every variable once", () => {
    const total = groups.reduce((sum, group) => sum + countOf(group), 0);
    expect(total).toBe(variableRows(all).length);
  });

  it("leaves out the values that are as they were before", () => {
    const rows = groups.flatMap(({ parts }) => parts.flatMap((part) => part.rows));
    expect(rows.find(([name]) => name === "primary")).toHaveLength(7);
    expect(rows.find(([name]) => name === "radius")).toEqual([
      "radius",
      "radius",
      expect.any(String),
      "1rem",
      "",
      "0rem",
    ]);
    for (const row of rows) expect(row.at(-1), row[0]).not.toBe("");
  });

  it("puts the four variables of a text style under it", () => {
    const text = groups.find(({ id }) => id === "text");
    expect(text?.parts.find(({ id }) => id === "body-sm")).toMatchObject({
      title: "Small body text",
      style: "glowyx-text-body-sm",
      rows: { length: 4 },
    });
  });

  it("puts a piece's own variables under its name, with the way to its page", () => {
    const button = all.find(({ id }) => id === "button");
    const own = { "--glowyx-button-edge": { default: "1px", what: "Its edge." } };
    const [part] =
      variablesByPart([{ ...button, variables: own } as unknown as Item]).at(-1)?.parts ?? [];
    expect(part).toMatchObject({ id: "button", href: "/docs/components/button/" });
  });
});

it("writes a route for the page of all and for each group, and no other than the site knows", () => {
  const routes = [...files.keys()].filter((path) => path.endsWith("page.tsx"));
  expect(routes).toHaveLength(groups.length + 1);
  const known = allPages(all).filter(
    ({ path, soon }) => path.startsWith("/docs/variables/") && !soon,
  );
  expect(known.map(({ path }) => `app/docs/(pieces)${path.slice(5)}page.tsx`).sort()).toEqual(
    routes.sort(),
  );
});

it("keeps the list small enough to load on the first key", () => {
  expect(files.get("generated/variables.ts")?.length).toBeLessThan(
    150 * Math.max(96, variableRows(all).length),
  );
});
