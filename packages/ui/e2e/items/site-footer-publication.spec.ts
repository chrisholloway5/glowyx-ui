import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "site-footer-publication", show: "block" };

test("reads on a phone in the order of the code", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await openPiece(page, show);
  const tops = await page
    .locator("footer h2")
    .evaluateAll((all) => all.map((heading) => Math.round(heading.getBoundingClientRect().top)));
  expect(tops.length).toBeGreaterThan(3);
  // The last two stand side by side.
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
  // Three pieces, and the rest at more width.
  await expect(page.locator("footer time:visible")).toHaveCount(4);
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(page.locator("footer time:visible")).toHaveCount(6);
});

test("keeps an article off the list that is being read", async ({ page }) => {
  await openPiece(page, show);
  const pieces = page.locator("footer li:has(time) a");
  const all = await pieces.allInnerTexts();
  const href = await pieces.first().getAttribute("href");
  const reading = href?.replace("#", "");
  await openPiece(page, show, { props: { reading } });
  const rest = await pieces.allInnerTexts();
  expect(rest).toHaveLength(all.length);
  expect(rest).not.toContain(all[0]);
  expect(rest.slice(0, -1)).toEqual(all.slice(1));
});

test("says that the sample sends nothing", { tag: "@engines" }, async ({ page }) => {
  await openPiece(page, show);
  const field = page.getByRole("textbox");
  await field.fill("ruth");
  await field.press("Enter");
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(field).toBeFocused();
  await field.fill("ruth@example.com");
  await field.press("Enter");
  await expect(page.getByText(/sends nothing|nothing (was|is|has been) sent/i)).toBeVisible();
});

test("has room for a finger at every link", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await openPiece(page, show);
  const small = await page.locator("footer nav a:visible").evaluateAll((all) =>
    all
      .filter((link) => !link.closest("p") && !link.closest("li:has(time)"))
      .filter((link) => link.getBoundingClientRect().height < 24)
      .map((link) => link.textContent),
  );
  expect(small).toEqual([]);
});
