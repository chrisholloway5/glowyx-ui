import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const open = (page: Page, props: Record<string, unknown> = {}) =>
  openPiece(page, { id: "product-page", show: "block" }, { props });

const button = (page: Page) =>
  page.locator("[data-slot=buy-box-action] [data-slot=add-to-cart-button-button]");
const bar = (page: Page) => page.locator("[data-slot=sticky-buy-bar]");
const picture = (page: Page) => page.locator("[data-slot=image-gallery-stage] [role=img]");

test("the colour changes the picture, the price and the address, and moves nothing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  await expect(picture(page).first()).toHaveAccessibleName("Rain coat in moss");
  await page.getByRole("tab", { name: "Rain coat in moss, from the back" }).click();
  const before = await button(page).boundingBox();
  await page.getByRole("radio", { name: "Pine" }).click();
  // Each colour begins with its first picture.
  await expect(
    page.getByRole("tab", { name: "Rain coat in pine", exact: true, selected: true }),
  ).toBeVisible();
  await expect.poll(() => new URL(page.url()).searchParams.get("colour")).toBe("pine");
  expect(await button(page).boundingBox()).toEqual(before);
});

test("on a phone the bar comes once the button is out of sight, and adds the same", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  // Something to scroll on to, as on a page.
  await open(page, { style: { paddingBottom: 1200 } });
  await expect(bar(page)).toBeHidden();
  await button(page).scrollIntoViewIfNeeded();
  await expect(bar(page)).toBeHidden();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(bar(page)).toBeVisible();

  // Without a size it leads back to the sizes, with the first of them that can be had in view.
  await bar(page)
    .getByRole("button", { name: /^Choose a size/ })
    .click();
  const sizes = page.getByRole("radiogroup", { name: "Size" });
  await expect(sizes).toBeInViewport();
  await page.getByRole("radio", { name: "M", exact: true }).click();
  await expect(button(page)).toHaveAccessibleName(/^Add to cart ?, Rain coat, Moss, M$/);

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(bar(page)).toContainText("Moss, M");
  await bar(page)
    .getByRole("button", { name: /^Add to cart ?, Rain coat, Moss, M$/ })
    .click();
  await expect(bar(page).getByRole("button", { name: /^In the cart/ })).toBeVisible();
});

test("the pictures stay while a long column beside them goes by", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  await open(page);
  const gallery = page.locator("[data-slot=image-gallery]");
  const top = () => gallery.evaluate((el) => el.getBoundingClientRect().top);
  const start = await top();
  await page.evaluate(() => window.scrollTo(0, 90));
  // They stop 24 px below the edge, and would be higher without a hold.
  await expect.poll(top).toBe(24);
  expect(start - 90).toBeLessThan(20);
});

test("a picture opens large, and it is the one that was on view", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  await page.getByRole("tab", { name: "Rain coat in moss, close up" }).click();
  await page.getByRole("link", { name: "Enlarge" }).click();
  const large = page.getByRole("dialog");
  await expect(large.getByRole("img", { name: "Rain coat in moss, close up" })).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(large).toBeHidden();
});

test("a size of the guide is chosen on the page, and the focus goes back", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page);
  const opener = page.getByRole("button", { name: "Size guide" });
  await opener.click();
  const guide = page.getByRole("dialog", { name: "Sizes, Rain coat" });
  await guide.getByRole("button", { name: "L", exact: true }).click();
  await expect(guide).toBeHidden();
  await expect(page.getByRole("radio", { name: "L", exact: true })).toBeChecked();
  await expect(page.getByText("Only 2 left")).toBeVisible();
  await expect(opener).toBeFocused();
});

test("an old link says that its colour is gone, until one is chosen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page, { search: "?colour=clay" });
  await page.evaluate(() => history.replaceState(null, "", `${location.search}&colour=clay`));
  const note = page.getByText("What this link led to isn't sold any more.");
  await expect(note).toBeVisible();
  await page.getByRole("radio", { name: "Pine" }).click();
  await expect(note).toBeHidden();
});
