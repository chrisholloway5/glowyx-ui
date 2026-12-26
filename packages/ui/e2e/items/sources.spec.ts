import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("sources");

test("many tiles stand in one row that scrolls, and the page doesn't", {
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
  // The row itself takes the focus too, and the arrow keys.
  await row.focus();
  const before = await left();
  await page.keyboard.press("ArrowLeft");
  await expect.poll(left).toBeLessThan(before);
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
  const passage = await page.getByText("Low water comes").nth(1).boundingBox();
  if (!passage) throw new Error("There is no second passage");
  await page.mouse.click(passage.x + 10, passage.y + 8);
  await expect(page).toHaveURL("https://b.example/page");
});

test("the icons on the button lie over each other a little, in both directions", async ({
  page,
}) => {
  for (const dir of ["ltr", "rtl"] as const) {
    await open(page, "Tiles", { dir });
    const icons = await page.locator("[data-slot=sources-icons] > *").evaluateAll((all) =>
      all.map((icon) => {
        const { left, right } = icon.getBoundingClientRect();
        return { left, right };
      }),
    );
    const [first, second] = dir === "ltr" ? icons : icons.slice(0, 2).reverse();
    expect((first?.right ?? 0) - (second?.left ?? 0), dir).toBe(4);
  }
});
