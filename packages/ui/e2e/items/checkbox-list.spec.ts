import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/checkbox-list.fixture");

/** Where the options of the first list stand: from the left, and from the top. */
const places = (page: Page) =>
  page
    .getByRole("group", { name: "Columns" })
    .locator("[data-slot=checkbox-list-item]")
    .evaluateAll((all) =>
      all.map((row) => {
        // Of rows in columns WebKit counts empty boxes in at the start of the list, which nobody sees.
        const seen = [...row.getClientRects()].find(({ width }) => width > 0);
        const { x, y } = seen ?? row.getBoundingClientRect();
        return [Math.round(x), Math.round(y)] as const;
      }),
    );

test("columns fill downwards, below All and above the parts at the end", async ({ page }) => {
  await open(page);
  const all = await places(page);
  const columns = [...new Set(all.map(([x]) => x))];
  expect(columns).toHaveLength(3);
  expect(all.map(([x]) => columns.indexOf(x))).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2]);
  expect(all.slice(3, 6).map(([, y]) => y)).toEqual(all.slice(0, 3).map(([, y]) => y));
  const list = page.getByRole("group", { name: "Columns" });
  const box = async (slot: string) => {
    const found = await list.locator(`[data-slot=${slot}]`).boundingBox();
    if (!found) throw new Error(`${slot} is not drawn`);
    return found;
  };
  const top = await box("checkbox-list-all");
  expect(top.width).toBe(600);
  expect(top.y + top.height).toBeLessThanOrEqual(all[0]?.[1] ?? 0);
  expect((await box("checkbox-list-extra")).y).toBeGreaterThan(all[2]?.[1] ?? 0);
  expect((await box("checkbox-list-none")).y).toBeGreaterThan((await box("checkbox-list-other")).y);
});

test.describe("on a small screen", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("there is one column, and nothing sticks out", async ({ page }) => {
    await open(page);
    expect(new Set((await places(page)).map(([x]) => x)).size).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});

test("the keys reach the text of Other, and the first option that more brings", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("checkbox", { name: "Other" }).focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("textbox", { name: "Please say which" })).toBeFocused();
  await page.keyboard.type("Rome");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Space");
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: "Other" })).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.getByRole("textbox")).toHaveValue("Rome");

  await page.getByRole("button", { name: "Show 5 more" }).focus();
  await page.keyboard.press("Enter");
  const some = page.getByRole("group", { name: "Some" });
  await expect(some.getByRole("checkbox", { name: "Option 5" })).toBeFocused();
});

test("a plain form finds its way back from a search without a match", async ({ page }) => {
  await open(page);
  const list = page.getByRole("group", { name: "Plain form" });
  await list.getByRole("searchbox").fill("xyz");
  await expect(list.getByRole("checkbox")).toHaveCount(0);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(list.getByRole("searchbox")).toHaveValue("");
  await expect(list.getByRole("checkbox", { name: "Option 1" })).toBeFocused();
});
