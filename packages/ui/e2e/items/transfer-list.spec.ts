import { expect, type Locator, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("transfer-list");

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It isn't on the page.");
  return box;
};

test("the lists stand beside each other, and below each other in a narrow place", async ({
  page,
}) => {
  await open(page, "Lists");
  const wide = page.getByRole("group", { name: "Letters" });
  const start = await boxOf(wide.locator('[data-side="start"]'));
  const end = await boxOf(wide.locator('[data-side="end"]'));
  expect(end.y).toBe(start.y);
  expect(end.height).toBe(start.height);
  expect(end.width).toBeCloseTo(start.width, 0);
  expect(end.x).toBeGreaterThan(start.x + start.width);

  const narrow = page.getByRole("group", { name: "Narrow" });
  const above = await boxOf(narrow.locator('[data-side="start"]'));
  const below = await boxOf(narrow.locator('[data-side="end"]'));
  expect(below.x).toBe(above.x);
  expect(below.y).toBeGreaterThan(above.y + above.height);
  // The arrows turn with the lists.
  const turnOf = (list: Locator) =>
    list
      .locator('[data-slot="transfer-list-arrow"]')
      .first()
      .evaluate((arrow) => getComputedStyle(arrow).rotate);
  expect(await turnOf(narrow)).toBe("90deg");
  expect(await turnOf(wide)).toBe("0deg");
});

test("the search stays in its panel, however narrow", async ({ page }) => {
  await open(page, "Lists");
  const tiny = page.getByRole("group", { name: "Tiny" });
  const panel = await boxOf(tiny.locator('[data-side="start"]'));
  const search = await boxOf(tiny.locator('[data-slot="listbox-search"]').first());
  expect(search.x + search.width).toBeLessThanOrEqual(panel.x + panel.width);
});

test("what has moved scrolls into sight in its list, and the page stays", async ({ page }) => {
  await open(page, "Lists");
  const list = page.getByRole("group", { name: "Narrow" });
  const available = list.getByRole("listbox", { name: "Available" });
  const chosen = list.getByRole("listbox", { name: "Chosen" });
  await list.getByRole("checkbox", { name: "Tick all in Available" }).click();
  await list.getByRole("button", { name: "Move 26 to Chosen" }).click();
  await expect(chosen.getByRole("option")).toHaveCount(26);
  await expect(available).toBeFocused();

  await chosen.getByRole("option", { name: "Letter Y" }).click();
  await list.getByRole("button", { name: "Move 1 to Available" }).click();
  await expect(chosen).toBeFocused();
  await chosen.evaluate((element) => element.scrollTo(0, 0));
  const before = await page.evaluate(() => window.scrollY);
  await available.getByRole("option", { name: "Letter Y" }).click();
  await list.getByRole("button", { name: "Move 1 to Chosen" }).press("Enter");
  await expect(chosen.getByRole("option")).toHaveCount(26);
  const inner = await boxOf(chosen);
  const row = await boxOf(chosen.getByRole("option", { name: "Letter Y" }));
  expect(row.y).toBeGreaterThanOrEqual(inner.y);
  expect(row.y + row.height).toBeLessThanOrEqual(inner.y + inner.height + 1);
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test("the keyboard alone ticks, moves and searches", async ({ page }) => {
  await open(page, "Lists");
  const list = page.getByRole("group", { name: "Letters" });
  await list.getByRole("combobox", { name: "Search Available" }).focus();
  await page.keyboard.type("letter q");
  const available = list.getByRole("listbox", { name: "Available" });
  await expect(available.getByRole("option")).toHaveCount(1);
  // Past the button that empties the search.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(available).toBeFocused();
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  await expect(list.getByRole("button", { name: "Move 1 to Chosen" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(list.getByRole("listbox", { name: "Chosen" }).getByRole("option")).toHaveText([
    "Letter A",
    "Letter Q",
    "Letter Z",
  ]);
  await expect(available).toBeFocused();
  await expect(available.getByRole("option")).toHaveCount(0);
});

test("2,000 entries tick and move at once", async ({ page }) => {
  await open(page, "Lists");
  const list = page.getByRole("group", { name: "Many" });
  await list.getByRole("checkbox", { name: "Tick all in Available" }).click();
  await list.getByRole("button", { name: "Move 2000 to Chosen" }).click();
  await expect(list.getByRole("listbox", { name: "Chosen" }).getByRole("option")).toHaveCount(2000);
  await expect(list.getByText("Nothing left to choose")).toBeVisible();
});
