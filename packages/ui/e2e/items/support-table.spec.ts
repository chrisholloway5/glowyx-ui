import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("support-table");

const box = async (target: Locator) => {
  const found = await target.boundingBox();
  if (!found) throw new Error("It isn't on the page.");
  return found;
};
const scroller = (page: Page) => page.locator("[data-slot=table-container]");
const head = (page: Page, name: string) => page.getByRole("columnheader", { name, exact: true });
const overflowOf = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const dir of ["ltr", "rtl"] as const) {
  test(`fifty versions scroll under the names, ${dir}`, { tag: "@engines" }, async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await open(page, "Fifty", { dir });
    expect(await overflowOf(page)).toBe(0);
    const name = page.getByRole("rowheader", { name: "Nesting" });
    const pinned = head(page, "Edge 133");
    const before = [await box(name), await box(pinned), await box(head(page, "Share"))];
    // Beside each other, from the start, and the sum at the end.
    const [first, second, last] = before as [
      (typeof before)[0],
      (typeof before)[0],
      (typeof before)[0],
    ];
    if (!first || !second || !last) throw new Error("They aren't there.");
    if (dir === "ltr") {
      expect(Math.abs(first.x + first.width - second.x)).toBeLessThanOrEqual(1);
      expect(last.x + last.width).toBeCloseTo(984, 0);
    } else {
      expect(Math.abs(second.x + second.width - first.x)).toBeLessThanOrEqual(1);
      expect(last.x).toBeCloseTo(16, 0);
    }
    await scroller(page).evaluate(
      (el, by) => el.scrollBy({ left: by }),
      dir === "ltr" ? 900 : -900,
    );
    await expect.poll(async () => (await box(name)).x).toBeCloseTo(first.x, 0);
    expect((await box(pinned)).x).toBeCloseTo(second.x, 0);
    expect((await box(head(page, "Share"))).x).toBeCloseTo(last.x, 0);
    // The name of a group stays over what is seen of its columns, clear of what is pinned.
    const group = page.locator("[data-slot=support-table-group]", { hasText: "Edge" });
    const seen = await box(group);
    if (dir === "ltr") expect(seen.x).toBeGreaterThanOrEqual(second.x + second.width - 1);
    else expect(seen.x + seen.width).toBeLessThanOrEqual(second.x + 1);
  });
}

test("shows one of fifty on a phone, and another from the list", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Fifty");
  expect(await overflowOf(page)).toBe(0);
  await expect(page.getByRole("columnheader")).toHaveCount(2);
  await expect(head(page, "Edge 133")).toBeVisible();
  const list = page.getByRole("combobox", { name: "Show" });
  await expect(list.getByRole("option")).toHaveCount(50);
  await list.selectOption({ label: "Firefox 117" });
  await expect(head(page, "Firefox 117")).toBeVisible();
  const cell = page.getByRole("row", { name: /^Nesting/ }).getByRole("cell");
  await expect(cell).toContainText("Partly");
  await expect(cell).toContainText("since 120");
  // The word is seen there, and the note is the first, though others come before it in the data.
  expect((await box(cell.getByText("Partly"))).width).toBeGreaterThan(30);
  await expect(cell.getByRole("link", { name: "Note 1" })).toBeVisible();
  await expect(page.getByRole("doc-endnotes").getByRole("listitem")).toHaveCount(1);
  // The name stays at the top while the page scrolls.
  await page.evaluate(() => window.scrollTo(0, 800));
  await expect.poll(async () => (await box(head(page, "Firefox 117"))).y).toBeLessThanOrEqual(1);
});

test("a phone has the same before a script runs", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Fifty", { hydrate: "never" });
  expect(await overflowOf(page)).toBe(0);
  const cells = page.getByRole("row", { name: /^Nesting/ }).getByRole("cell");
  await expect(cells).toHaveCount(1);
  await expect(page.getByRole("combobox", { name: "Show" })).toBeVisible();
});

test("a head stays in a box that scrolls both ways", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await open(page, "Box");
  expect((await box(scroller(page))).height).toBe(400);
  const top = (await box(head(page, "Feature"))).y;
  await scroller(page).evaluate((el) => el.scrollBy({ left: 500, top: 600 }));
  await expect.poll(async () => Math.round((await box(head(page, "Feature"))).y - top)).toBe(0);
  // With the keys, too.
  await scroller(page).focus();
  const before = await scroller(page).evaluate((el) => el.scrollLeft);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => scroller(page).evaluate((el) => el.scrollLeft)).toBeGreaterThan(before);
});

test("a number leads to its note, and back", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Plans");
  // Two columns fit, with their notes.
  await expect(page.getByRole("columnheader")).toHaveCount(3);
  const container = scroller(page);
  expect(await container.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  const marks = page.getByRole("doc-noteref", { name: "Note 1" });
  await expect(marks).toHaveCount(2);
  await marks.nth(1).focus();
  await page.keyboard.press("Enter");
  const note = page.getByRole("doc-endnotes").getByRole("listitem");
  await expect(note).toBeFocused();
  await note.getByRole("doc-backlink").nth(1).press("Enter");
  await expect(marks.nth(1)).toBeFocused();
});

test("a number shows its note there", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Popover");
  const mark = page.getByRole("doc-noteref", { name: "Note 1" }).first();
  await mark.click();
  const note = page.getByRole("dialog", { name: "Note 1" });
  await expect(note).toContainText("Once an hour.");
  const { x, width } = await box(note);
  expect(x).toBeGreaterThanOrEqual(0);
  expect(x + width).toBeLessThanOrEqual(320);
  await page.keyboard.press("Escape");
  await expect(note).toHaveCount(0);
  await expect(mark).toBeFocused();
  // Paper can't be pressed: there the note stands below.
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("[data-slot=support-table-printed]")).toBeVisible();
});

test("the signs can be told apart in forced colours", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.setViewportSize({ width: 1000, height: 700 });
  await open(page, "Plans");
  for (const state of ["yes", "partly", "no"]) {
    const sign = page.locator(`[data-slot=support-table-sign][data-state=${state}]`).first();
    await expect(sign.locator("svg")).toBeVisible();
    const [ink, paper] = await sign.evaluate((el) => [
      getComputedStyle(el.querySelector("svg") as Element).color,
      getComputedStyle(document.body).backgroundColor,
    ]);
    expect(ink).not.toBe(paper);
  }
});
