import { expect, type Page, test } from "@playwright/test";
import { pagesWith } from "../../test/pdf.js";
import { needs } from "./engines.js";
import { itemPage } from "./page.js";

const { open } = itemPage("invoice");
const tag = "@engines";

const lines = (page: Page) => page.getByRole("table", { name: "Items" });
const paper = {
  format: "A4",
  margin: { top: "15mm", right: "15mm", bottom: "15mm", left: "15mm" },
};

/** What stands out of the box at a side. What only screen readers get counts for nothing. */
const outside = (page: Page) =>
  page.locator("[data-slot=invoice]").evaluate((bill) => {
    const room = bill.getBoundingClientRect();
    return [...bill.querySelectorAll<HTMLElement>("[data-slot]")]
      .filter((each) => !each.closest("svg, [data-slot=invoice-watermark], .sr-only"))
      .filter((each) => {
        const { left, right, width } = each.getBoundingClientRect();
        return width > 1 && (left < room.left - 1 || right > room.right + 1);
      })
      .map((each) => `${each.dataset.slot} ${each.textContent?.slice(0, 20)}`);
  });

test("is a table with heads on a phone too, where it is drawn as a list", { tag }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page, "Bill", { host: "reset" });
  const table = lines(page);
  await expect(table.getByRole("columnheader")).toHaveText([
    "Description",
    "Quantity",
    "Unit price",
    "Tax",
    "Discount",
    "Amount",
  ]);
  await expect(table.getByRole("rowheader")).toHaveCount(1);
  await expect(table.getByRole("cell")).toHaveCount(5);

  const tops = await table
    .locator("tbody > tr > *")
    .evaluateAll((cells) => cells.map((cell) => Math.round(cell.getBoundingClientRect().top)));
  const [description, quantity, price, , , amount] = tops;
  // The amount beside the description, and the rest below.
  expect(amount).toBe(description);
  expect(quantity).toBeGreaterThan(description ?? Number.NaN);
  expect(price).toBe(quantity);
  const boxes = page.locator("[data-slot=table-container]");
  for (const box of await boxes.all()) {
    expect(await box.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    expect(await box.getAttribute("tabindex")).toBeNull();
  }
});

test("shows its heads and one line for each row where there is room", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await open(page, "Bill", { host: "reset" });
  await expect(lines(page).getByText("Unit price")).toBeVisible();
  const tops = await lines(page)
    .locator("tbody > tr > *")
    .evaluateAll((cells) => cells.map((cell) => Math.round(cell.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
  await expect(page.locator("[data-slot=invoice-times]")).toBeHidden();
  // An A4 sheet, 210 by 297 mm.
  const sheet = await page.locator("[data-slot=invoice]").boundingBox();
  expect(sheet?.width).toBeCloseTo(793.7, 0);
  expect((sheet?.height ?? 0) / (sheet?.width ?? 1)).toBeCloseTo(297 / 210, 1);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`long words and large amounts fit into 220 pixels, ${dir}`, { tag }, async ({ page }) => {
    await open(page, "Long", { host: "reset", dir });
    expect(await outside(page)).toEqual([]);
  });
}

test("is written in the direction of its own language, not of the page's", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  const isFirstLeft = () =>
    page.locator("tbody > tr").evaluate((row) => {
      const at = (cell: Element | null) => cell?.getBoundingClientRect().left ?? Number.NaN;
      return at(row.firstElementChild) < at(row.lastElementChild);
    });
  await open(page, "Arabic", { host: "reset" });
  expect(await isFirstLeft()).toBe(false);
  await open(page, "Bill", { host: "reset", dir: "rtl" });
  expect(
    await page
      .locator("tbody")
      .first()
      .locator("tr")
      .evaluate((row) => {
        const at = (cell: Element | null) => cell?.getBoundingClientRect().left ?? Number.NaN;
        return at(row.firstElementChild) < at(row.lastElementChild);
      }),
  ).toBe(true);
});

test("a dark page prints it black on white, without a frame", { tag }, async ({ page }) => {
  await open(page, "Bill", { host: "reset", dark: true });
  const bill = page.locator("[data-slot=invoice]");
  await expect(bill).not.toHaveCSS("background-color", "rgb(255, 255, 255)");
  await page.emulateMedia({ media: "print" });
  await expect(bill).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(bill).toHaveCSS("color", "rgb(0, 0, 0)");
  await expect(bill).toHaveCSS("border-top-width", "0px");
  await expect(bill).toHaveCSS("box-shadow", /^(rgba\(0, 0, 0, 0\) 0px 0px 0px 0px(, )?)+$/);
  await expect(page.locator("[data-slot=invoice-sheet]")).toHaveCSS("padding", "0px");
  // Browsers leave out the fills behind words, so a word may not be light.
  await expect(page.locator("[data-slot=invoice-status]")).toHaveCSS("color", "rgb(0, 0, 0)");
  await expect(page.locator("[data-slot=invoice-detail]")).toHaveCSS("color", "rgb(68, 68, 68)");
  await expect(page.locator("[data-slot=invoice-totals-amount]")).toHaveCSS(
    "color",
    "rgb(0, 0, 0)",
  );
});

test("three hundred lines have the heads and the word for void on every page", async ({
  page,
  browserName,
}) => {
  needs("sheets of paper", browserName);
  await open(page, "Many", { host: "reset" });
  await page.addStyleTag({
    content:
      "thead th { color: #1010a0 !important } [data-slot=invoice-watermark] text { fill: #10a010 !important } tbody { color: #a01010 !important }",
  });
  const pdf = await page.pdf(paper);
  const pages = pagesWith(pdf, "#a01010");
  expect(pages.length).toBeGreaterThan(8);
  expect(pagesWith(pdf, "#1010a0")).toEqual(pages);
  expect(pagesWith(pdf, "#10a010")).toEqual(pages);

  // The first page has less room below something else, such as the name of an app.
  await page.evaluate(() => document.body.style.setProperty("padding-top", "240px"));
  const lower = await page.pdf({ ...paper, format: "Letter" });
  expect(pagesWith(lower, "#10a010")).toEqual(pagesWith(lower, "#a01010"));
});

test("the totals never stand on a page without a line", async ({ page, browserName }) => {
  needs("sheets of paper", browserName);
  await open(page, "Growing", { host: "reset" });
  await page.addStyleTag({
    content:
      "tbody tr:last-child * { color: #1010a0 !important } [data-slot=invoice-totals] * { color: #10a010 !important }",
  });
  const pages: number[] = [];
  for (let count = 13; count < 22; count++) {
    const pdf = await page.pdf(paper);
    const totals = pagesWith(pdf, "#10a010");
    expect(totals, `${count} lines`).toHaveLength(1);
    expect(pagesWith(pdf, "#1010a0"), `${count} lines`).toEqual(totals);
    pages.push(...totals);
    await page.getByRole("button", { name: "One more" }).click();
    await expect(page.locator("tbody tr")).toHaveCount(count + 1);
  }
  // The end of the first page was among them.
  expect(new Set(pages)).toEqual(new Set([1, 2]));
});
