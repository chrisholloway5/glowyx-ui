import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const tag = "@engines";
const show = { id: "bento-local", show: "block" };

const ring = (page: Page) => page.getByRole("link", { name: /^Ring \+44/ });
const way = (page: Page) => page.getByRole("link", { name: /^Directions to 4 Mill Lane/ });

/** The boxes of the cells, in the order of the page. */
const cells = (page: Page) =>
  page.evaluate(() => {
    const link = document.querySelector('a[href^="tel:"]');
    let grid = link?.parentElement;
    while (grid && getComputedStyle(grid).display !== "grid") grid = grid.parentElement;
    if (!grid) throw new Error("no grid");
    const all = grid.getBoundingClientRect();
    return {
      all: { x: all.x, y: all.y, width: all.width, height: all.height },
      each: [...grid.children].map((cell) => {
        const { x, y, width, height } = cell.getBoundingClientRect();
        return { x, y, width, height };
      }),
    };
  });

async function open(page: Page, width: number, props = {}) {
  await page.setViewportSize({ width, height: 900 });
  await openPiece(page, show, { props });
}

test("fills its rows at every width, and is no wider than the window", { tag }, async ({
  page,
}) => {
  await open(page, 1280);
  for (const width of [320, 390, 600, 768, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const { all, each } = await cells(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}`).toBe(width);
    for (const cell of each) {
      expect(cell.height, `${width}`).toBeGreaterThanOrEqual(48);
      expect(cell.x, `${width}`).toBeGreaterThanOrEqual(all.x - 1);
      expect(cell.x + cell.width, `${width}`).toBeLessThanOrEqual(all.x + all.width + 1);
    }
    // No cell lies on another one, and what they leave free are the gaps alone.
    const free = await page.evaluate(
      ({ all, each }) => {
        let empty = 0;
        for (let x = all.x + 40; x < all.x + all.width; x += 40) {
          for (let y = all.y + 20; y < all.y + all.height; y += 20) {
            const near = each.some(
              (cell) =>
                x > cell.x - 20 &&
                x < cell.x + cell.width + 20 &&
                y > cell.y - 20 &&
                y < cell.y + cell.height + 20,
            );
            if (!near) empty++;
          }
        }
        return empty;
      },
      { all, each },
    );
    expect(free, `holes at ${width}`).toBe(0);
  }
});

/** How far the hours of the week stand out of their cell, which cuts them off. */
const hoursOver = (page: Page) =>
  page.evaluate(() => {
    const table = document.querySelector("table");
    let cell = table?.parentElement;
    while (cell && getComputedStyle(cell).overflowX === "visible") cell = cell.parentElement;
    if (!table || !cell) throw new Error("no hours");
    return table.getBoundingClientRect().right - cell.getBoundingClientRect().right;
  });

test("cuts no hours off, neither beside other cells nor in large letters", { tag }, async ({
  page,
}) => {
  await open(page, 1280);
  for (const width of [320, 390, 640, 680, 740, 768, 820, 1000, 1024, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await hoursOver(page), `${width}`).toBeLessThanOrEqual(-8);
  }
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  for (const width of [390, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await hoursOver(page), `${width} at 200 %`).toBeLessThanOrEqual(-8);
  }
});

test("keeps the hours off the edge of their cell in a font with wide letters", { tag }, async ({
  page,
}) => {
  await open(page, 1280);
  // As wide as the font that many a Linux has: a fifth wider than ours.
  await page.addStyleTag({
    content: 'body, body * { font-family: Verdana, "DejaVu Sans", sans-serif !important }',
  });
  for (const width of [320, 390, 640, 768, 1000, 1024, 1100, 1152, 1200, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await hoursOver(page), `${width}`).toBeLessThanOrEqual(-8);
  }
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await hoursOver(page), `${width} at 200 %`).toBeLessThanOrEqual(-8);
  }
});

test("breaks no word of a link where a phone has large letters", { tag }, async ({ page }) => {
  await open(page, 390);
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  const lines = await ring(page)
    .getByText("Ring us", { exact: true })
    .evaluate((element) => element.getClientRects().length);
  expect(lines).toBe(1);
});

test("whether it is open, the phone and the way are on the first screen of a phone", {
  tag,
}, async ({ page }) => {
  const asked: string[] = [];
  await page.setViewportSize({ width: 390, height: 760 });
  await openPiece(page, show, { onForeign: (url) => asked.push(url) });
  await expect(page.getByText("Open, closes at 21:30")).toBeInViewport({ ratio: 1 });
  await expect(ring(page)).toBeInViewport({ ratio: 1 });
  await expect(way(page)).toBeInViewport({ ratio: 1 });
  await expect(ring(page)).toHaveAttribute("href", "tel:+441632960144");
  expect(decodeURIComponent((await way(page).getAttribute("href")) ?? "")).toContain("4 Mill Lane");
  expect(asked).toEqual([]);
});

test.describe(() => {
  test.use({ timezoneId: "Pacific/Auckland" });
  test("has the dish of the place's own day, and else of the next one", { tag }, async ({
    page,
  }) => {
    await open(page, 1280);
    await expect(page.getByText("Split pea soup")).toBeVisible();
    await expect(page.getByText("Today", { exact: true })).toBeVisible();
    await open(page, 1280, { at: "2027-03-21T12:10:00Z" });
    await expect(page.getByText("On Tuesday", { exact: true })).toBeVisible();
    await expect(page.getByText("Leek and mustard soup")).toBeVisible();
    await expect(page.getByText("Closed, opens Tuesday at 08:00")).toBeVisible();
  });
});

test("each link takes the focus once, and the drawn pin never does", { tag }, async ({ page }) => {
  await open(page, 1280);
  await ring(page).focus();
  await expect(ring(page)).toBeFocused();
  await expect(page.getByRole("button")).toHaveCount(0);
  const stops = await page.evaluate(
    () =>
      document.querySelectorAll('[aria-hidden="true"] :is(a[href], button:not([tabindex="-1"]))')
        .length,
  );
  expect(stops).toBe(0);
});

test("closes up when it has less to say", { tag }, async ({ page }) => {
  const place = {
    name: "The Low Door",
    phone: "+44 1632 960 144",
    address: { lines: ["4 Mill Lane"], city: "Brindlemoor", country: "GB" },
  };
  await open(page, 1280, { place, offers: null, access: null, pictures: [] });
  const { all, each } = await cells(page);
  expect(each).toHaveLength(2);
  expect(all.height).toBeLessThan(260);
  await expect(page.getByText("Opening hours")).toHaveCount(0);
});

test("says all of it without scripts", { tag }, async ({ browser, page }) => {
  await open(page, 390);
  const plain = await withoutScripts(browser, page);
  await expect(plain.getByText("Split pea soup")).toBeVisible();
  await expect(plain.getByText("Open, closes at 21:30")).toBeVisible();
  await expect(plain.getByRole("img")).toHaveCount(2);
  await plain.context().close();
});
