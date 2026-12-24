import { expect, type Page, test } from "@playwright/test";
import { test as withClipboard } from "../clipboard.js";
import { fixture } from "../support.js";

const openPage = fixture("../items/variant-matrix.fixture");
const cell = (page: Page, row: string, column: string) =>
  page.getByRole("textbox", { name: `${row}, ${column}, quantity`, exact: false }).first();
const boxOf = async (page: Page, row: string, column: string) => {
  const box = await cell(page, row, column).boundingBox();
  if (!box) throw new Error("The cell isn't drawn.");
  return box;
};

test("Enter goes down through a table that scrolls, never under its head", async ({ page }) => {
  await openPage(page);
  await cell(page, "C1", "S2").click();
  for (const text of ["12", "7", "3"]) {
    await page.keyboard.type(text);
    await page.keyboard.press("Enter");
  }
  await expect(cell(page, "C4", "S2")).toBeFocused();
  // The number that is there is marked, so typing takes its place.
  await page.keyboard.press("ArrowUp");
  await page.keyboard.type("4");
  await expect(cell(page, "C3", "S2")).toHaveValue("4");

  for (let i = 0; i < 9; i++) await page.keyboard.press("Enter");
  await expect(cell(page, "C12", "S2")).toBeFocused();
  for (let i = 0; i < 9; i++) await page.keyboard.press("Shift+Enter");
  await expect(cell(page, "C3", "S2")).toBeFocused();
  const head = await page.getByRole("columnheader", { name: "S2", exact: true }).boundingBox();
  const input = await boxOf(page, "C3", "S2");
  expect(input.y).toBeGreaterThanOrEqual((head?.y ?? 0) + (head?.height ?? 0) - 1);
});

test("the first column stays, and Tab brings the next cell clear of it", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 700 });
  await openPage(page);
  await cell(page, "C1", "S1").click();
  for (let i = 0; i < 9; i++) await page.keyboard.press("Tab");
  await expect(cell(page, "C1", "S10")).toBeFocused();
  for (let i = 0; i < 7; i++) await page.keyboard.press("Shift+Tab");
  await expect(cell(page, "C1", "S3")).toBeFocused();
  const head = await page.getByRole("rowheader", { name: "C1", exact: true }).boundingBox();
  const input = await boxOf(page, "C1", "S3");
  expect(input.x).toBeGreaterThanOrEqual((head?.x ?? 0) + (head?.width ?? 0) - 1);
});

withClipboard(
  "cells from the clipboard fill a block, and one number is only typed",
  async ({ page }) => {
    await openPage(page);
    // As a spreadsheet does it, through the real clipboard: the page has no address that may write it.
    const copy = (text: string) =>
      page.evaluate((copied) => {
        const fill = (event: ClipboardEvent) => {
          event.clipboardData?.setData("text/plain", copied);
          event.preventDefault();
        };
        document.addEventListener("copy", fill, { once: true });
        document.execCommand("copy");
      }, text);
    await copy("1\t2\n3\t4\n");
    await cell(page, "C2", "S2").click();
    await page.keyboard.press("ControlOrMeta+V");
    await expect(cell(page, "C2", "S3")).toHaveValue("2");
    await expect(cell(page, "C3", "S2")).toHaveValue("3");
    await expect(page.getByText("4 numbers pasted.").first()).toBeVisible();
    await copy("25\n");
    await cell(page, "C5", "S1").click();
    await page.keyboard.press("ControlOrMeta+V");
    await expect(cell(page, "C5", "S1")).toHaveValue("25");
    await expect(cell(page, "C6", "S1")).toHaveValue("");
  },
);

test("an order above the stock isn't sent, and the focus goes to that cell", async ({ page }) => {
  await openPage(page);
  await cell(page, "C1", "S1").fill("5");
  await cell(page, "C2", "S2").fill("60");
  await page.getByRole("button", { name: "Order" }).click();
  await expect(cell(page, "C2", "S2")).toBeFocused();
  await cell(page, "C2", "S2").fill("50");
  await page.getByRole("button", { name: "Order" }).click();
  await expect(page).toHaveTitle("C1-S1:5,C2-S2:50");
});

test("a phone shows a list that is still a table", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openPage(page);
  const first = await boxOf(page, "C1", "S1");
  const second = await boxOf(page, "C1", "S2");
  expect(second.x).toBe(first.x);
  expect(second.y).toBeGreaterThan(first.y + first.height);
  await expect(page.getByRole("rowheader", { name: "C1", exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "Quantities" }).getByRole("row")).toHaveCount(41);
  await cell(page, "C1", "S1").click();
  await page.keyboard.press("Enter");
  await expect(cell(page, "C2", "S1")).toBeFocused();
});
