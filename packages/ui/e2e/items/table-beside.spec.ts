import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "table-beside", show: "block" };
const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
/** The link of a row, by the number of its tool. */
const row = (page: Page, id: string) => page.getByRole("link", { name: new RegExp(`${id}$`) });
/** The panel with the whole of a tool in it. What scrolls inside it has the same name. */
const panel = (page: Page, id: string) =>
  page
    .getByRole("region", { name: new RegExp(`${id}$`) })
    .and(page.locator("[data-slot=record-panel]"))
    .filter({ hasText: "Serial number" });
const asked = (page: Page, name: string) => new URL(page.url()).searchParams.get(name);
const wider = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("a record opens beside its row, and closing leaves the page and the focus where they were", async ({
  page,
}) => {
  await openPiece(page, show);
  const link = page.getByRole("rowheader").nth(17).getByRole("link");
  const id = (await link.getAttribute("href"))?.replace("?open=", "") ?? "";
  await link.scrollIntoViewIfNeeded();
  const top = () => page.evaluate(() => Math.round(window.scrollY));
  const before = await top();
  await link.click();
  await expect(panel(page, id)).toBeVisible();
  await expect(page.getByRole("heading", { name: new RegExp(id) })).toBeFocused();
  expect(Math.abs((await top()) - before)).toBeLessThan(2);
  // The panel takes its room from the list, which keeps its first columns.
  await expect(page.getByRole("columnheader", { name: "Place" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Price a day" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(panel(page, id)).toHaveCount(0);
  await expect(page.getByRole("columnheader", { name: "Price a day" })).toBeVisible();
  await expect(link).toBeFocused();
  expect(Math.abs((await top()) - before)).toBeLessThan(2);
  expect(asked(page, "open")).toBeNull();
});

test("going on leads into the next page, and a new visit and Back find their way", async ({
  page,
}) => {
  await openPiece(page, show);
  const last = page.getByRole("rowheader").nth(24).getByRole("link");
  await last.click();
  await expect(page.getByText("25 of 64", { exact: true })).toBeVisible();
  const before = asked(page, "open");
  await button(page, "Next tool").click();
  await expect(page.getByText("26 of 64", { exact: true })).toBeVisible();
  await expect(page.getByText("26 to 50 of 64")).toBeVisible();
  await expect.poll(() => asked(page, "open")).not.toBe(before);
  const id = asked(page, "open") ?? "";
  await expect(panel(page, id)).toBeVisible();
  const first = page
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader") })
    .first();
  await expect(first).toHaveAttribute("aria-current", "true");
  await page.reload();
  await expect(panel(page, id)).toBeVisible();
  await expect(page.getByText("26 to 50 of 64")).toBeVisible();
  await page.goBack();
  await expect(panel(page, id)).toHaveCount(0);
  await expect(page.getByText("1 to 25 of 64")).toBeVisible();
});

test("a price is changed with the keyboard alone, and stands in the list too", async ({ page }) => {
  await openPiece(page, show);
  await row(page, "T-116").focus();
  await page.keyboard.press("ArrowDown");
  await expect(row(page, "T-137")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(panel(page, "T-137")).toBeVisible();
  await button(page, "Change price a day").focus();
  await page.keyboard.press("Enter");
  const field = page.getByRole("textbox", { name: "price a day" });
  await expect(field).toBeFocused();
  await field.fill("cheap");
  // It can't be saved like this, and the next record would take it away.
  await button(page, "Next tool").click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Keep writing" }).click();
  await field.fill("41,5");
  await field.press("Enter");
  await expect(panel(page, "T-137").getByText("€41.50")).toBeVisible();
  await button(page, "Hand out").or(button(page, "Take back")).click();
  await expect(panel(page, "T-137").getByText("In the yard")).toBeVisible();
  await button(page, "Close").click();
  await expect(
    page.getByRole("row", { name: /T-137/ }).getByRole("cell", { name: "€41.50" }),
  ).toBeVisible();
});

test("on a small phone the record lies over the list, and nothing is wider than the screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openPiece(page, show);
  expect(await wider(page)).toBe(0);
  await expect(page.getByRole("columnheader")).toHaveText(["Tool", "State"]);
  const link = page.getByRole("rowheader").nth(2).getByRole("link");
  await link.click();
  const over = page.getByRole("dialog");
  await expect(over.getByText("Serial number")).toBeVisible();
  await expect(over.getByRole("heading").first()).toBeFocused();
  expect(await wider(page)).toBe(0);
  const box = await over.boundingBox();
  expect(box?.width).toBeCloseTo(320, 0);
  // Back closes it, as on every phone.
  await page.goBack();
  await expect(over).toHaveCount(0);
  await expect(link).toBeFocused();
});

test("on paper stands the list, or the record alone, without the buttons", async ({ page }) => {
  await openPiece(page, show);
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("searchbox")).toBeHidden();
  await expect(page.getByRole("navigation", { name: "Pages of tools" })).toBeHidden();
  await expect(page.getByRole("table")).toBeVisible();
  await page.emulateMedia({ media: "screen" });
  await row(page, "T-116").click();
  await expect(panel(page, "T-116")).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("table")).toBeHidden();
  await expect(panel(page, "T-116").getByRole("button", { name: "Next tool" })).toBeHidden();
  const { width } = (await panel(page, "T-116").boundingBox()) ?? {};
  expect(width).toBeGreaterThan(1_200);
});
