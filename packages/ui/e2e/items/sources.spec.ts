import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("sources");

test("many tiles stand in one row that scrolls by itself, also with the keys", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 500, height: 600 });
  await open(page, "Tiles");
  const row = page.locator("[data-slot=sources-row]");
  const left = () => row.evaluate((box) => box.scrollLeft);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(500);
  // A link out of sight comes into it with the focus.
  await page.getByRole("link", { name: /Page of i/ }).focus();
  await expect(page.getByRole("link", { name: /Page of i/ })).toBeInViewport({ ratio: 1 });
  await expect.poll(left).toBeGreaterThan(500);
});

test("the whole tile is the link, and nobody is asked for an icon", {
  tag: "@engines",
}, async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => asked.push(request.url()));
  await page.route("https://*.example/**", (route) => route.fulfill({ body: "The page" }));
  await open(page, "Tiles");
  await expect(page.getByRole("listitem")).toHaveCount(9);
  expect(asked.filter((url) => url.includes(".example"))).toEqual([]);
  // On the passage, far from the title.
  await page.getByText("Low water comes").nth(1).click();
  await expect(page).toHaveURL("https://b.example/page");
});
