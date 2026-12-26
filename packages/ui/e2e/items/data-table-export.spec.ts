import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { pagesWith } from "../../test/pdf.js";
import { fixture } from "../support.js";
import { needs } from "./engines.js";

const open = fixture(
  "../items/data-table-export.fixture",
  "[data-slot=data-table-export-head] th { color: #1010a0 }",
);

const choose = async (page: Page, name: string) => {
  await page.getByRole("button", { name: "Export" }).click();
  await page.getByRole("menuitem", { name }).click();
};

test("every sheet of paper has the header, and none the rest of the page", async ({
  page,
  browserName,
}) => {
  needs("sheets of paper", browserName);
  await open(page);
  await choose(page, "Print");
  await expect(page.locator("[data-slot=data-table-export-sheet]")).toBeAttached();
  await expect(page.locator("[data-glowyx-print=area]")).toBeAttached();
  const pdf = await page.pdf({ format: "A4" });
  const sheets = pagesWith(pdf, "#1010a0");
  expect(sheets.length).toBeGreaterThan(1);
  expect(sheets).toEqual(sheets.map((_, i) => i + 1));
  expect(pagesWith(pdf, "#10a010"), "the last row").toEqual([sheets.length]);
  expect(pagesWith(pdf, "#a01010"), "the rest of the page").toEqual([]);
});

test("the browser saves the file, and the focus is on the button again", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const [file] = await Promise.all([page.waitForEvent("download"), choose(page, "CSV file")]);
  expect(file.suggestedFilename()).toMatch(/^rooms-\d{4}-\d\d-\d\d\.csv$/);
  const text = await readFile(await file.path(), "utf8");
  expect(text.split("\r\n")).toHaveLength(152);
  expect(text.startsWith("\ufeffRoom,Note\r\nRoom 1,\r\n")).toBe(true);
  await expect(page.getByRole("button", { name: "Export" })).toBeFocused();
  await expect(page.getByRole("status")).toHaveText(/^rooms-.*\.csv, 150 rows$/);
});
