import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "article-related", show: "block" };

test("opens a piece wherever its card is pressed", { tag: "@engines" }, async ({ page }) => {
  await openPiece(page, show);
  const cards = page.getByRole("article");
  await expect(cards).toHaveCount(3);
  for (const card of await cards.all()) await expect(card.getByRole("link")).toHaveCount(1);
  const picture = await cards.nth(1).locator("svg").first().boundingBox();
  await page.mouse.click((picture?.x ?? 0) + 20, (picture?.y ?? 0) + 20);
  await expect(page).toHaveURL(/#the-last-chandler$/);
});

test("has the first beside the others, and above them on a phone", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show);
  const boxes = async () =>
    Promise.all((await page.getByRole("article").all()).map(async (card) => card.boundingBox()));
  const [lead, second, third] = await boxes();
  expect(second?.x).toBeGreaterThan((lead?.x ?? 0) + (lead?.width ?? 0));
  expect(second?.y).toBe(lead?.y);
  expect(third?.x).toBe(second?.x);
  // The heights of the two don't come from the first one's.
  expect(third?.y).toBeLessThan((second?.y ?? 0) + (second?.height ?? 0) + 60);

  await page.setViewportSize({ width: 390, height: 900 });
  const [above, below] = await boxes();
  expect(below?.y).toBeGreaterThan((above?.y ?? 0) + (above?.height ?? 0));
  expect(below?.x).toBe(above?.x);
});

test("reads each title before its reason", async ({ page }) => {
  await openPiece(page, show, { props: { look: "text" } });
  const first = page.getByRole("article").first();
  expect(await first.evaluate((card) => card.textContent)).toMatch(/^Back in the waterPart 5/);
  const title = await first.getByRole("heading").boundingBox();
  const reason = await first.getByText(/^Part 5/).boundingBox();
  expect(reason?.y).toBeLessThan(title?.y ?? 0);
});
