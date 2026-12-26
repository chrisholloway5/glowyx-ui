import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "export-dialog", show: "block" };
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
const look = (page: Page) => page.getByRole("region", { name: "First five lines" });

async function open(
  page: Page,
  props: Record<string, unknown> = {},
  size = { width: 1280, height: 900 },
) {
  await page.setViewportSize(size);
  await openPiece(page, show, { props });
  await button(page, "Export…").click();
  await expect(page.getByRole("dialog", { name: "Export deliveries" })).toBeVisible();
}

async function download(page: Page) {
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    button(page, /^Export \d+ rows$/).click(),
  ]);
  return { name: file.suggestedFilename(), text: await readFile(await file.path(), "utf8") };
}

test("the file begins with the lines that were shown, and has all rows", async ({ page }) => {
  await open(page);
  await page.getByRole("radio", { name: "CSV for programs" }).click();
  const seen = (await look(page).locator("pre").textContent()) ?? "";
  expect(seen.trim().split("\n")).toHaveLength(6);
  const { name, text } = await download(page);
  expect(name).toMatch(/^deliveries-\d{4}-\d\d-\d\d\.csv$/);
  const plain = (words: string) => words.replaceAll("\r", "");
  expect(plain(text).startsWith(plain(seen))).toBe(true);
  expect(text.trim().split("\r\n")).toHaveLength(341);
  await expect(button(page, "Download again")).toBeFocused();
  await expect(page.getByText(`${name} is ready`)).toBeVisible();
});

test("a region with a decimal comma gets semicolons, whole numbers and harmless texts", async ({
  page,
}) => {
  await open(page, { locale: "de-DE" });
  await expect(look(page).getByRole("cell", { name: "3,25" })).toBeVisible();
  await expect(look(page).getByRole("cell", { name: "18.11.2026" }).first()).toBeVisible();
  const { text } = await download(page);
  expect(text.charCodeAt(0)).toBe(0xfeff);
  const second = text.split("\r\n")[1];
  expect(second).toContain(';"3,25";');
  expect(second).toContain("'=Ring at the gate");
  expect(second).toContain('"\t003404341610940215"');
});

test("columns are ticked and put in order with the keyboard, and the look follows", async ({
  page,
}) => {
  await open(page);
  await button(page, "8 of 14 columns").click();
  await expect(page.getByText("Price: Only the bookkeeping may export prices.")).toBeVisible();
  await page.getByRole("checkbox", { name: "Number" }).press("Space");
  await expect(look(page).getByRole("columnheader").first()).toHaveText("Day");
  await button(page, "Move Customer").focus();
  // Past Number, which has lost its tick, and past Day.
  await page.keyboard.press("Alt+ArrowUp");
  await page.keyboard.press("Alt+ArrowUp");
  await expect(look(page).getByRole("columnheader").first()).toHaveText("Customer");
  await expect(button(page, "7 of 14 columns")).toBeVisible();
});

test("Stop makes no file, and the dialog can be used at once", async ({ page }) => {
  let files = 0;
  page.on("download", () => files++);
  await open(page);
  await button(page, "Export 340 rows").click();
  await expect(button(page, "Stop")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Stopped. No file was made.")).toBeVisible();
  await expect(button(page, "Export 340 rows")).toBeFocused();
  // Longer than the whole sample takes.
  await page.waitForTimeout(1500);
  expect(files).toBe(0);
});

test("on a small phone nothing is wider than the screen, and the buttons stay in sight", async ({
  page,
}) => {
  await open(page, {}, { width: 320, height: 600 });
  await expect(button(page, "Export 340 rows")).toBeInViewport({ ratio: 1 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
  const inside = await look(page).evaluate(
    (element) => element.getBoundingClientRect().right <= window.innerWidth,
  );
  expect(inside).toBe(true);
});
