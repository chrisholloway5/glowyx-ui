import { expect, type Page, test } from "@playwright/test";
import { pagesWith } from "../../test/pdf.js";
import { needs } from "./engines.js";
import { itemPage } from "./page.js";

const { open } = itemPage("print-area");
const tag = "@engines";

/** The dialog opens and says nothing of its end, so the page stays as it goes to the printer. */
async function openStill(page: Page, scene: string, options: { dark?: boolean } = {}) {
  await open(page, scene, { host: "reset", ...options });
  await page.evaluate(() => {
    window.print = () => {
      document.documentElement.dataset.dialogs = String(
        Number(document.documentElement.dataset.dialogs ?? 0) + 1,
      );
    };
  });
}
const dialogs = (page: Page) => page.locator("html[data-dialogs]");
const button = (page: Page, name: string) => page.getByRole("button", { name });

/** The width and height of each sheet, in points. */
async function sheetsOf(page: Page) {
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString("latin1");
  return Array.from(pdf.matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g), (match) =>
    match.slice(1).map(Number),
  );
}

test("Ctrl+P puts the area alone on paper, without its frame", { tag }, async ({ page }) => {
  await openStill(page, "Invoice");
  await page.keyboard.press("ControlOrMeta+p");
  await expect(dialogs(page)).toHaveAttribute("data-dialogs", "1");
  await page.emulateMedia({ media: "print" });
  const area = page.getByTestId("area");
  await expect(area).toBeVisible();
  await expect(page.getByTestId("menu")).toBeHidden();
  await expect(page.getByTestId("cookies")).toBeHidden();
  await expect(button(page, "Print the invoice")).toBeHidden();
  await expect(area).toHaveCSS("padding", "0px");
  await expect(area).toHaveCSS("border-top-width", "0px");
  await expect(area).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  expect(await area.boundingBox()).toMatchObject({ x: 0, y: 0 });
  await page.emulateMedia({ media: "screen" });
  await expect(area).toHaveCSS("padding", "24px");
});

test("a dark page prints black, and is dark again", { tag }, async ({ page }) => {
  await openStill(page, "Invoice", { dark: true });
  const area = page.getByTestId("area");
  const color = () => area.evaluate((element) => getComputedStyle(element).color);
  const dark = await color();
  await button(page, "Print the invoice").click();
  await expect(dialogs(page)).toHaveCount(1);
  await page.emulateMedia({ media: "print" });
  expect(await color()).toBe("rgb(0, 0, 0)");
  await expect(page.getByTestId("date")).toHaveCSS("color", "rgb(68, 68, 68)");
  await expect(page.getByRole("link")).toHaveCSS("color", "rgb(0, 0, 0)");
  await page.keyboard.press("Shift");
  await page.emulateMedia({ media: "screen" });
  await expect.poll(color).toBe(dark);
});

test("a link is its words, also where the app writes addresses on paper", async ({ page }) => {
  await openStill(page, "Invoice");
  await page.addStyleTag({
    content: '@media print { a[href]::after { content: " (" attr(href) ")" } }',
  });
  await page.emulateMedia({ media: "print" });
  const after = await page
    .getByRole("link")
    .evaluate((link) => getComputedStyle(link, "::after").content);
  expect(after).toBe("none");
});

test("a long table has its head on each sheet, and its sum on the last", async ({
  page,
  browserName,
}) => {
  needs("sheets of paper", browserName);
  await openStill(page, "LongInvoice");
  await page.addStyleTag({
    content: "thead th { color: #1010a0 !important } tfoot td { color: #10a010 !important }",
  });
  await button(page, "Print the invoice").click();
  await expect(dialogs(page)).toHaveCount(1);
  const pdf = await page.pdf({ preferCSSPageSize: true });
  const heads = pagesWith(pdf, "#1010a0");
  expect(heads.length).toBeGreaterThan(1);
  expect(heads).toEqual(heads.map((_, index) => index + 1));
  expect(pagesWith(pdf, "#10a010")).toEqual(heads.slice(-1));
});

test("each area has its own paper", async ({ page, browserName }) => {
  needs("sheets of paper", browserName);
  await openStill(page, "ReturnLabel");
  await button(page, "Print the return label").click();
  await expect(dialogs(page)).toHaveAttribute("data-dialogs", "1");
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("small-print")).toHaveCSS("color", "rgb(0, 0, 0)");
  await page.emulateMedia({ media: "screen" });
  // Chromium says after a PDF that the print is over.
  const label = await sheetsOf(page);
  expect(label).toHaveLength(1);
  // A6 is 105 by 148 mm.
  expect(label[0]?.[0]).toBeCloseTo(297.6, -1);
  expect(label[0]?.[1]).toBeCloseTo(419.5, -1);

  await button(page, "Print the advice").click();
  await expect(dialogs(page)).toHaveAttribute("data-dialogs", "2");
  expect(await sheetsOf(page)).toEqual([[612, 792]]);
});

test("a receipt is one sheet, as long as what is on it", async ({ page, browserName }) => {
  needs("sheets of paper", browserName);
  await openStill(page, "Receipt");
  await button(page, "Print the receipt").click();
  await expect(dialogs(page)).toHaveCount(1);
  const sheets = await sheetsOf(page);
  expect(sheets).toHaveLength(1);
  expect(sheets[0]?.[0]).toBeCloseTo(226.8, 0);
  expect(sheets[0]?.[1]).toBeGreaterThan(100);
  expect(sheets[0]?.[1]).toBeLessThan(260);
});

test("the button has the focus again after the print", { tag }, async ({ page }) => {
  await openStill(page, "Invoice");
  const print = button(page, "Print the invoice");
  await print.focus();
  await page.keyboard.press("Enter");
  await expect(dialogs(page)).toHaveCount(1);
  // On paper it is gone, and a browser may take the focus from what is gone. Here it surely does.
  await page.emulateMedia({ media: "print" });
  await expect(print).toBeHidden();
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.emulateMedia({ media: "screen" });
  await page.keyboard.press("Shift");
  await expect(print).toBeFocused();
});
