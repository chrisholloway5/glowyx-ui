import { expect, test } from "@playwright/test";
import { hasPage, isDrawn, itemHref, kinds } from "../src/content/kinds";
import { items } from "../src/lists/items";

const pieces = items.filter(hasPage);
const folders = new Set(pieces.map(({ kind }) => `/docs/${kinds[kind].page}/`));
const drawn = new Set(pieces.filter(isDrawn).map(itemHref));
const withVariants = new Set(
  pieces.filter((item) => isDrawn(item) && item.variants !== null).map(itemHref),
);

for (const path of [
  "/",
  "/docs/getting-started/",
  ...folders,
  ...pieces.map(itemHref),
  ...pieces.flatMap(({ kind, id }) => (kind === "block" ? [`/blocks/${id}/`] : [])),
]) {
  test(`${path} is whole, silent in the console and fits a 320px phone`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(path);
    await expect(page.locator("main h1").first()).toBeVisible();
    if (drawn.has(path)) {
      await expect(page.getByRole("tab", { name: "Preview" }).first()).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await expect(page.getByRole("tab", { name: "CLI" })).toBeVisible();
      await expect(page.getByRole("table", { name: /props/i }).first()).toBeVisible();
    }
    if (withVariants.has(path)) {
      await page.getByRole("button", { name: /^Show all \d+ variants$/ }).click();
      await expect(page.getByRole("button", { name: "Hide the variants" })).toBeVisible();
    }
    const width = await page.evaluate(async () => {
      await document.fonts.ready;
      return document.documentElement.scrollWidth;
    });
    expect(width).toBeLessThanOrEqual(320);
    expect(errors).toEqual([]);
  });
}

test("/docs/ leads to Getting started", async ({ page }) => {
  await page.goto("/docs/");
  await expect(page.locator("main h1")).toHaveText("Getting started");
});
