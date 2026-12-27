import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "report-page", show: "block" };
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const chapter = (page: Page, name: string) => page.getByRole("heading", { level: 2, name });
const choose = async (page: Page, name: string) => {
  await page.getByRole("combobox", { name: "Report" }).click();
  await page.getByRole("option", { name }).click();
};
const wider = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const top = (page: Page, name: string) =>
  chapter(page, name).evaluate((heading) => heading.getBoundingClientRect().top);

test("a link leads to a chapter of a report that is still to be loaded", async ({ page }) => {
  await openPiece(page, show);
  const link = new URL(page.url());
  link.searchParams.set("period", "2025-Q4");
  link.hash = "repairs";
  await page.goto("about:blank");
  await page.goto(link.href);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Ostrand Swimming Hall: fourth quarter of 2025",
  );
  await expect.poll(() => top(page, "Repairs")).toBeLessThan(200);
  expect(await top(page, "Repairs")).toBeGreaterThanOrEqual(0);
});

test("a report is chosen with the keyboard, and Back leads to the one before", async ({ page }) => {
  await openPiece(page, show);
  const list = page.getByRole("combobox", { name: "Report" });
  await list.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("option", { name: "First quarter of 2026" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByText("6 repairs were done, for €7,110 in all.")).toBeVisible();
  await expect(list).toBeFocused();
  await expect.poll(() => new URL(page.url()).searchParams.get("period")).toBe("2025-Q4");
  await page.goBack();
  await expect(page.getByText("28 repairs were done, for €40,300 in all.")).toBeVisible();
});

test("the list of chapters leads to them and marks the one that is read", async ({ page }) => {
  await page.setViewportSize({ width: 1_440, height: 700 });
  await openPiece(page, show);
  const contents = page.getByRole("navigation", { name: "In this report" });
  await contents.getByRole("link", { name: "Heat" }).click();
  await expect.poll(() => top(page, "Heat")).toBeLessThan(200);
  await expect(contents.getByRole("link", { name: "Heat" })).toHaveAttribute(
    "aria-current",
    /true|location/,
  );
  expect(new URL(page.url()).hash).toBe("#heat");
});

test("on paper there is the report alone, light at night, with no table cut off", async ({
  page,
}) => {
  await openPiece(page, show, { mode: "dark" });
  await expect(page.getByRole("figure", { name: "Visits in each week" })).toBeVisible();
  await page.evaluate(() => dispatchEvent(new Event("beforeprint")));
  await page.emulateMedia({ media: "print" });
  // A4 without its margins.
  await page.setViewportSize({ width: 673, height: 1_000 });
  await expect(button(page, "Print or PDF")).toBeHidden();
  await expect(page.getByRole("navigation", { name: "In this report" })).toBeHidden();
  await expect(page.getByRole("button", { name: /^Download as CSV/ })).toHaveCount(0);
  const link = page.getByRole("link", { name: /^Read it online/ });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute("href", /period=2026-Q1$/);
  // Dark words on white.
  const words = await chapter(page, "Visits").evaluate((heading) => {
    const canvas = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
    canvas.fillStyle = getComputedStyle(heading).color;
    canvas.fillRect(0, 0, 1, 1);
    return Math.max(...canvas.getImageData(0, 0, 1, 1).data.slice(0, 3));
  });
  expect(words).toBeLessThan(90);
  const repairs = page.getByRole("table", { name: /Every repair of the quarter/ });
  await expect(repairs.getByRole("columnheader")).toHaveText([
    "Day",
    "What",
    "Where",
    "Done by",
    "Cost",
  ]);
  const looks = await repairs.evaluate((table) => {
    const styleOf = (element: Element | null) => getComputedStyle(element as Element);
    return {
      // Anything that scrolls would keep the head off the second page.
      box: styleOf(table.parentElement).overflowX,
      head: styleOf(table.querySelector("thead")).display,
      sum: styleOf(table.querySelector("tfoot")).display,
      isCut: table.getBoundingClientRect().right > document.documentElement.clientWidth + 1,
    };
  });
  expect(looks).toEqual({
    box: "visible",
    head: "table-header-group",
    sum: "table-row-group",
    isCut: false,
  });
  await page.evaluate(() => dispatchEvent(new Event("afterprint")));
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("the button prints the report and nothing beside it", async ({ page }) => {
  await page.addInitScript(() => {
    window.print = () => {
      const path = [...document.querySelectorAll("[data-glowyx-print=area]")];
      (window as { printed?: string[] }).printed = [
        document.title,
        ...path.map((element) => element.tagName),
      ];
    };
  });
  await openPiece(page, show);
  await expect(button(page, "Print or PDF")).toBeEnabled();
  await button(page, "Print or PDF").click();
  await expect
    .poll(() => page.evaluate(() => (window as { printed?: string[] }).printed))
    .toEqual(["Ostrand Swimming Hall: first quarter of 2026", "ARTICLE"]);
});

for (const dir of [undefined, "rtl"] as const) {
  test(`fits a small phone, ${dir ?? "ltr"}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openPiece(page, show, { dir });
    await expect(page.getByRole("figure", { name: "Heat in each week" })).toBeVisible();
    expect(await wider(page)).toBeLessThanOrEqual(0);
    // The two columns that a phone has no room for stand below what was repaired.
    const row = page.getByRole("row", { name: /New heat exchanger put in/ });
    await expect(row.getByText("Boiler room, Norrby Heating")).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Where" })).toBeHidden();
    await choose(page, "Second quarter of 2026");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This report isn't made yet");
    expect(await wider(page)).toBeLessThanOrEqual(0);
  });
}
