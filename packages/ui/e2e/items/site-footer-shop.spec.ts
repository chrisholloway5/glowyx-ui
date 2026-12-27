import { expect, type Page, test } from "@playwright/test";
import { blockFromServer } from "./block-from-server.js";
import { openPiece } from "./page.js";

const show = { id: "site-footer-shop", show: "block" };
const fromServer = blockFromServer("site-footer-shop");

/** The upper edge of each question. */
const questions = (page: Page) =>
  page
    .locator("footer h2")
    .filter({ hasText: "?" })
    .evaluateAll((all) => all.map((one) => Math.round(one.getBoundingClientRect().top)));

for (const [name, props] of [
  ["four", {}],
  ["three", { payment: null }],
  ["three without the prices", { delivery: null }],
  ["two", { delivery: null, help: null }],
] as const)
  test(`leaves none of ${name} answers alone below the others, at any width`, async ({ page }) => {
    await openPiece(page, show, { props });
    const alone: string[] = [];
    for (let width = 320; width <= 1600; width += 64) {
      await page.setViewportSize({ width, height: 900 });
      const tops = await questions(page);
      const rows = [...new Set(tops)].map((top) => tops.filter((one) => one === top).length);
      if (rows.at(-1) === 1 && Math.max(...rows) > 1) alone.push(`${width}: ${rows.join("+")}`);
    }
    expect(alone).toEqual([]);
  });

test("nothing among the answers moves when the browser says whether somebody is there", async ({
  page,
}) => {
  const heights = () =>
    page
      .locator("footer h2")
      .filter({ hasText: "?" })
      .evaluateAll((all) => all.map((one) => one.parentElement?.getBoundingClientRect().height));
  const status = page.locator("[data-slot=status]");
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await fromServer(page, { hydrate: "never" });
    await expect(status).toHaveCount(1);
    await expect(status).toBeHidden();
    const before = await heights();
    await fromServer(page);
    await expect(status).toBeVisible();
    await expect(status).toHaveText(/^(Open now|Back) /);
    expect(await heights()).toEqual(before);
  }
});

test("shows a phone every answer, and folds the links below them", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openPiece(page, show);
  for (const label of [
    "Delivery to other countries",
    "Send something back",
    "More about paying",
    "Questions and answers",
  ])
    await expect(page.getByRole("link", { name: label })).toBeVisible();
  const saved = page.getByRole("link", { name: "Your saved things" });
  await expect(saved).toBeHidden();
  await page.getByRole("button", { name: "Your order" }).click();
  await expect(saved).toBeVisible();
});

test("has every link on a phone without scripts", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await fromServer(page, { hydrate: "never" });
  const hidden = await page
    .locator("footer a")
    .evaluateAll((links) => links.filter((link) => !link.getClientRects().length).length);
  expect(hidden).toBe(0);
});

test("fits a small phone with text twice as large", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPiece(page, show);
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  const outside = await page
    .locator("footer *")
    .evaluateAll((all) =>
      all
        .filter((one) => !one.closest(".sr-only") && one.getBoundingClientRect().right > 320)
        .map((one) => one.outerHTML.slice(0, 80)),
    );
  expect(outside).toEqual([]);
});
