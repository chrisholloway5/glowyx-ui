import { expect, it } from "vitest";
import type { TemplateRow } from "../../../apps/docs/src/site/block-rows.ts";
import { loadItems } from "../../items/load.ts";
import { templateRows } from "./templates.ts";

it("writes a row for every template, and nothing without one", async () => {
  const all = await loadItems();
  const templates = all.filter((item) => item.kind === "block").map(({ id }) => id);
  const files = await templateRows(all);
  expect([...files.keys()]).toEqual(["templates.json"]);
  const rows: TemplateRow[] = JSON.parse(String(files.get("templates.json")));
  expect(rows.map(({ id }) => id).sort()).toEqual(templates.sort());
  expect(rows[0]).toMatchObject({ title: expect.any(String), pictures: expect.any(Array) });

  expect((await templateRows([])).size).toBe(0);
});
