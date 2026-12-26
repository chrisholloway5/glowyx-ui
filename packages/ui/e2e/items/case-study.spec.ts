import { expect, test } from "@playwright/test";
import { pagesWith } from "../../test/pdf.js";
import { openPiece } from "./page.js";

const piece = { id: "case-study", show: "block" };
const margin = { top: "15mm", right: "15mm", bottom: "15mm", left: "15mm" };

test("prints on two sheets, with the address at the end and nothing to press", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium makes a PDF");
  await openPiece(page, piece);
  const last = page.getByText("sillmoor.example/work/school-yard");
  await last.evaluate((line) => line.style.setProperty("color", "#1001a0", "important"));
  for (const format of ["A4", "Letter"]) {
    const pdf = await page.pdf({ format, margin });
    expect(pagesWith(pdf, "#1001a0"), format).toEqual([2]);
    expect(pdf.toString("latin1").match(/\/Type\s*\/Page\b(?!s)/g), format).toHaveLength(2);
  }
  await page.emulateMedia({ media: "print" });
  await expect(last).toBeVisible();
  await expect(page.getByRole("link", { name: "Ask for a walk" })).toBeHidden();
  await expect(page.getByRole("link", { name: "All work" })).toBeHidden();
  await expect(page.getByRole("heading", { name: "Two more" })).toBeHidden();
  await expect(page.getByText("Maud Everlant, gardens")).toBeVisible();
});

test("on a phone the numbers and names are open, in this order, and nothing is wider than the window", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPiece(page, piece);
  const tops: number[] = [];
  for (const place of [
    page.getByRole("heading", { level: 1 }),
    page.getByText("cooler on the yard at noon"),
    page.getByText("Maud Everlant, gardens"),
    page.getByRole("heading", { name: "How it was" }),
    page.getByText("Customer name"),
    page.getByRole("heading", { name: "What came of it" }),
    page.getByRole("link", { name: "Ask for a walk" }),
  ]) {
    await expect(place).toBeVisible();
    tops.push((await place.boundingBox())?.y ?? Number.NaN);
  }
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
  const wide: number[] = [];
  for (const width of [220, 320, 390, 600, 768, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
      wide.push(width);
  }
  expect(wide).toEqual([]);
});

test("the facts go along on a wide window, and a chapter's address leads to its title", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, piece);
  await page.getByRole("link", { name: "What came of it" }).click();
  const title = page.getByRole("heading", { name: "What came of it" });
  await expect(title).toBeInViewport({ ratio: 1 });
  expect((await title.boundingBox())?.y).toBeGreaterThan(8);
  await expect(page.getByText("Maud Everlant, gardens")).toBeInViewport();
  expect(new URL(page.url()).hash).toBe("#what-came-of-it");
});

test("no figure is wider than its place, whatever its unit", { tag: "@engines" }, async ({
  page,
}) => {
  const results = ["1,250,000 kWh", "−40%", "3 of 4"].map((value, index) => ({
    value,
    label: `Measured ${index}`,
    basis: "Against last year",
  }));
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await openPiece(page, piece, { props: { results } });
    const over = await page.locator("dd bdi").evaluateAll((all) =>
      all.map((one) => {
        const place = (one.closest("dd") as HTMLElement).getBoundingClientRect();
        return one.getBoundingClientRect().right - place.right;
      }),
    );
    expect(Math.max(...over), `${width}`).toBeLessThanOrEqual(1);
  }
});
