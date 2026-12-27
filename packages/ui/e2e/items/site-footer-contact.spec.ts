import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const tag = "@engines";
const show = { id: "site-footer-contact", show: "block" };

const footer = (page: Page) => page.locator("footer");
const heading = (page: Page, name: string) => page.getByRole("heading", { name });
const pin = (page: Page) => page.getByRole("button", { name: /Wexcombe Electrics/ });
const ring = (page: Page) => page.getByRole("link", { name: "Ring +44 1632 960 118" });
const way = (page: Page) => page.getByRole("link", { name: "Way there, to 11 Mill Lane" });

async function top(of: ReturnType<Page["locator"]>) {
  const box = await of.boundingBox();
  if (!box) throw new Error("nothing there");
  return box.y;
}

async function open(page: Page, width: number, props = {}) {
  await page.setViewportSize({ width, height: 900 });
  await openPiece(page, show, { props });
}

test("a phone has the two large buttons first and the plan last", { tag }, async ({ page }) => {
  await open(page, 390);
  const tall = (await ring(page).first().boundingBox())?.height ?? 0;
  expect(tall).toBeGreaterThanOrEqual(44);
  const order = [
    await top(ring(page).first()),
    await top(heading(page, "Opening hours")),
    await top(heading(page, "Where we are")),
    await top(heading(page, "Reach us")),
    await top(pin(page)),
  ];
  expect(order).toEqual([...order].sort((one, other) => one - other));
  await expect(way(page)).toHaveCount(1);
});

for (const dir of [undefined, "rtl"] as const) {
  test(`cuts no name on the plan in two${dir ? ", from right to left either" : ""}`, {
    tag,
  }, async ({ page }) => {
    await openPiece(page, show, dir && { dir });
    // As wide as the font that many a Linux has: a fifth wider than ours.
    await page.addStyleTag({
      content: 'body, body * { font-family: Verdana, "DejaVu Sans", sans-serif !important }',
    });
    for (const width of [320, 345, 390, 430, 540, 640, 700, 768, 900, 1024, 1280, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const seen = await page.evaluate(() => {
        const names = [...document.querySelectorAll("svg text")];
        const frame = names[0]?.closest(".overflow-hidden")?.getBoundingClientRect();
        if (!frame) throw new Error("no plan");
        return names.flatMap((name) => {
          const box = name.getBoundingClientRect();
          const isOut =
            Number.parseFloat(getComputedStyle(name).fontSize) === 0 ||
            box.right < frame.left ||
            box.left > frame.right ||
            box.bottom < frame.top ||
            box.top > frame.bottom;
          const isWhole =
            box.left >= frame.left - 1 &&
            box.right <= frame.right + 1 &&
            box.top >= frame.top - 1 &&
            box.bottom <= frame.bottom + 1;
          return isOut ? [] : [`${name.textContent}${isWhole ? "" : ", cut"}`];
        });
      });
      expect(
        seen.filter((name) => name.endsWith(", cut")),
        `${width}`,
      ).toEqual([]);
      expect(seen, `${width}`).toContain("Mill Lane");
    }
  });
}

test("a wide window has the four side by side, and one link for the way", { tag }, async ({
  page,
}) => {
  await open(page, 1280);
  const [hours, visit, reach] = [
    await top(heading(page, "Opening hours")),
    await top(heading(page, "Where we are")),
    await top(heading(page, "Reach us")),
  ];
  expect(hours).toBe(visit);
  expect(visit).toBe(reach);
  await expect(way(page)).toHaveCount(1);
  const href = decodeURIComponent((await way(page).getAttribute("href")) ?? "");
  expect(href).toContain("11 Mill Lane");
});

test("asks nobody for anything, and is no wider than the window", { tag }, async ({ page }) => {
  const asked: string[] = [];
  await openPiece(page, show, { onForeign: (url) => asked.push(url) });
  for (const width of [320, 390, 640, 768, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await pin(page).scrollIntoViewIfNeeded();
    await pin(page).click({ timeout: 5000 });
    await page.keyboard.press("Escape");
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}`).toBe(width);
  }
  expect(asked).toEqual([]);
});

test.describe(() => {
  test.use({ timezoneId: "Pacific/Honolulu" });
  test("puts equal days together, and marks the day that it is at the shop", { tag }, async ({
    page,
  }) => {
    // Half past midnight on Friday there is still Thursday here.
    await open(page, 1280, { at: "2027-03-19T00:30:00Z" });
    const table = page.getByRole("table", { name: "Opening hours" });
    await expect(table.getByRole("row", { name: /Monday to Thursday/ })).toHaveCount(1);
    const today = table.locator('[aria-current="date"], [data-today]');
    await expect(today.first()).toContainText("Friday");
  });
});

test("a holiday stands below the week in the days before it", { tag }, async ({ page }) => {
  await open(page, 1280);
  await expect(footer(page).getByText("Good Friday")).toBeVisible();
  await open(page, 1280, { at: "2027-03-02T10:40:00Z" });
  await expect(footer(page).getByText("Good Friday")).toHaveCount(0);
});

test("says all of it without scripts", { tag }, async ({ browser, page }) => {
  await open(page, 390);
  const plain = await withoutScripts(browser, page);
  await expect(ring(plain).first()).toBeVisible();
  await expect(plain.getByRole("table", { name: "Opening hours" })).toBeVisible();
  await expect(plain.getByText("11 Mill Lane").first()).toBeVisible();
  await plain.context().close();
});
