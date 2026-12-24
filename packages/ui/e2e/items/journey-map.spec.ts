import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/journey-map.fixture");
const rect = (locator: Locator) =>
  locator.evaluate((element) => {
    const { left, right, top, bottom, width } = element.getBoundingClientRect();
    return { left, right, top, bottom, width };
  });
const box = (page: Page) => page.locator("[data-slot=table-container]");

for (const dir of ["ltr", "rtl"] as const) {
  test(`each point stands over the middle of its stage, however long the texts are, ${dir}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page, { dir });
    const away = await page.getByRole("columnheader").evaluateAll((heads) => {
      const middle = (element: Element) => {
        const { left, width } = element.getBoundingClientRect();
        return left + width / 2;
      };
      const points = [...document.querySelectorAll("table [data-slot=journey-map-point]")];
      return heads.map((head, i) => Math.abs(middle(head) - middle(points[i] as Element)));
    });
    expect(away).toHaveLength(6);
    expect(Math.max(...away)).toBeLessThan(1);
  });

  test(`the line goes through its points, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page, { dir });
    const away = await page.locator("table [data-slot=journey-map-line]").evaluateAll((lines) => {
      const points = [...document.querySelectorAll("table [data-slot=journey-map-point]")];
      // Where each piece begins, and it begins at the point of its stage or of the one before.
      return lines.flatMap((line, stage) =>
        [...line.querySelectorAll("path")].map((path) => {
          const start = path.getPointAtLength(0);
          const matrix = path.getScreenCTM() as DOMMatrix;
          const at = new DOMPoint(start.x, start.y).matrixTransform(matrix);
          return Math.min(
            ...[stage - 1, stage].map((i) => {
              const dot = points[i]?.getBoundingClientRect();
              if (!dot) return Number.POSITIVE_INFINITY;
              return Math.hypot(at.x - dot.left - dot.width / 2, at.y - dot.top - dot.height / 2);
            }),
          );
        }),
      );
    });
    // One piece at each end, and two in each stage between them.
    expect(away).toHaveLength(10);
    expect(Math.max(...away)).toBeLessThan(1.5);
  });
}

test("the names of the lanes stay while the stages scroll by", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await open(page);
  const name = page.getByRole("rowheader", { name: "Does" });
  const before = await rect(name);
  await box(page).evaluate((element) => element.scrollTo(10_000, 0));
  await expect(page.getByRole("columnheader", { name: "Repair" })).toBeInViewport({ ratio: 1 });
  expect((await rect(name)).left).toBeCloseTo(before.left, 0);
});

test("a narrow map is a section for each stage, and scrolls nowhere", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page);
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 3 })).toHaveCount(6);
  await expect(page.getByRole("button", { name: "Find" })).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(page.getByRole("table")).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 3 })).toHaveCount(0);
});

test("on paper four stages stand on a sheet, and none is cut off", async ({ page }) => {
  // The width of an A4 sheet between its margins.
  await page.setViewportSize({ width: 718, height: 1000 });
  await open(page);
  await page.emulateMedia({ media: "print" });
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await expect(page.getByRole("table")).toHaveCount(2);
  const sheets = await box(page).evaluateAll((boxes) =>
    boxes.map((sheet) => ({
      over: sheet.scrollWidth - sheet.clientWidth,
      stage: sheet.querySelectorAll("th")[1]?.getBoundingClientRect().width ?? 0,
    })),
  );
  expect(sheets.map(({ over }) => over)).toEqual([0, 0]);
  expect(Math.abs((sheets[0]?.stage ?? 0) - (sheets[1]?.stage ?? 0))).toBeLessThan(2);
});
