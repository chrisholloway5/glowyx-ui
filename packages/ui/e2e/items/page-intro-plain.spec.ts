import { expect, type Page, test } from "@playwright/test";
import { leastContrast } from "./least-contrast.js";
import { openPiece } from "./page.js";

const show = { id: "page-intro-plain", show: "block" };

const trail = ["Home", "Who it's for", "Museums", "Long nights", "The queue outside", "Chairs"].map(
  (label, at, all) => (at < all.length - 1 ? { label, href: `#${at}` } : { label }),
);

const top = (page: Page) =>
  page.locator("h1").evaluate((title) => Math.round(title.getBoundingClientRect().top + scrollY));

test("has the title at the same height with any path", { tag: "@engines" }, async ({ page }) => {
  for (const width of [390, 700, 1280]) {
    await page.setViewportSize({ width, height: 700 });
    const tops: number[] = [];
    for (const props of [{}, { trail }, { trail: [] }]) {
      await openPiece(page, show, { props });
      tops.push(await top(page));
    }
    expect(new Set(tops).size, `${tops} at ${width}`).toBe(1);
    // On a phone's first screen, below a header of its site.
    expect(tops[0]).toBeLessThan(160);
  }
});

test("a phone has the way to the page above in place of the path", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await openPiece(page, show, { props: { trail } });
  const path = page.getByRole("navigation", { name: "Breadcrumbs" });
  await expect(path.getByRole("link")).toHaveCount(1);
  await expect(path.getByRole("link", { name: "Back to The queue outside" })).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 700 });
  await expect(path.getByRole("link")).toHaveCount(5);
});

for (const align of ["start", "center"] as const)
  test(`keeps its words readable on a white photograph (${align})`, async ({ page }) => {
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 700 });
      const props = { look: "picture", align, date: "2026-03-14", trail };
      await openPiece(page, show, { props });
      await page.addStyleTag({
        content: "[aria-hidden] > svg { background: white } [aria-hidden] > svg > * { opacity: 0 }",
      });
      const words = page.locator("h1, h1 ~ p, nav a:visible");
      expect(await words.count()).toBeGreaterThanOrEqual(4);
      for (const text of await words.all()) {
        expect(await leastContrast(page, text), await text.innerText()).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

test("has the button at the end of the title's line, and below the words on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await openPiece(page, show);
  const button = page.getByRole("link", { name: "See a finished plan" });
  const title = page.locator("h1");
  const middle = async (one: typeof title) => {
    const box = await one.boundingBox();
    return box ? box.y + box.height / 2 : Number.NaN;
  };
  expect(Math.abs((await middle(button)) - (await middle(title)))).toBeLessThanOrEqual(3);
  await page.setViewportSize({ width: 390, height: 700 });
  const words = await page.locator("h1 + p").boundingBox();
  const box = await button.boundingBox();
  expect(box?.y).toBeGreaterThan((words?.y ?? 0) + (words?.height ?? 0));
  expect(box?.width).toBeLessThan(220);
});
