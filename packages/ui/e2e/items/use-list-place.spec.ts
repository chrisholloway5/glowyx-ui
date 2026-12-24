import { expect, type Page, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-list-place");

const coat = (page: Page, id: number) =>
  page.getByRole("link", { name: `Coat ${id}`, exact: true });
const topOf = async (page: Page, id: number) => (await coat(page, id).boundingBox())?.y ?? -9999;

/** Loads 72, and brings one of the last into the middle of the window. */
async function goDown(page: Page, id: number) {
  await page.getByRole("button", { name: "Load more" }).click();
  await expect(coat(page, 48)).toBeAttached();
  await page.getByRole("button", { name: "Load more" }).click();
  await coat(page, id).evaluate((link) => link.scrollIntoView({ block: "center" }));
  return topOf(page, id);
}

test("Back brings the product back to its height, without a ring for a pointer @engines", async ({
  page,
  browserName,
}) => {
  await open(page, "App");
  const top = await goDown(page, 65);
  expect(top).toBeGreaterThan(0);
  await coat(page, 65).click();
  await expect(page.getByRole("heading", { name: "Coat 65" })).toBeVisible();
  await page.goBack();
  await expect.poll(() => topOf(page, 65)).toBeCloseTo(top, 0);
  expect(await page.evaluate(() => document.querySelector(":focus-visible"))).toBeNull();
  // The browser has its part back, and doesn't use it to go to its own pixel.
  await expect.poll(() => page.evaluate(() => history.scrollRestoration)).toBe("auto");
  expect(await topOf(page, 65)).toBeCloseTo(top, 0);

  // On from there, as if one had never left. WebKit's Tab passes links by.
  if (browserName !== "webkit") {
    await page.keyboard.press("Tab");
    await expect(coat(page, 66)).toBeFocused();
  }

  // A link to the list is a new visit.
  await coat(page, 66).click();
  await page.getByRole("link", { name: "All coats" }).click();
  await expect(coat(page, 24)).toBeAttached();
  await page.waitForFunction(() => scrollY === 0);
  await expect(coat(page, 25)).toHaveCount(0);
});

test("the keyboard is back on the link, and it shows", async ({ page }) => {
  await open(page, "App");
  await goDown(page, 65);
  await coat(page, 64).focus();
  await page.keyboard.press("Tab");
  await expect(coat(page, 65)).toBeFocused();
  const top = await topOf(page, 65);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Coat 65" })).toBeVisible();
  await page.goBack();
  await expect(coat(page, 65)).toBeFocused();
  expect(await topOf(page, 65)).toBeCloseTo(top, 0);
  expect(await coat(page, 65).evaluate((link) => link.matches(":focus-visible"))).toBe(true);
});

test("a wheel that turns first wins", async ({ page }) => {
  await open(page, "App");
  await goDown(page, 65);
  await coat(page, 65).click();
  await expect(page.getByRole("heading", { name: "Coat 65" })).toBeVisible();
  await page.evaluate(() => {
    // In the 50 ms before the products are there.
    addEventListener("popstate", () =>
      setTimeout(() => dispatchEvent(new WheelEvent("wheel", { deltaY: 40 })), 10),
    );
  });
  await page.goBack();
  await expect(coat(page, 72)).toBeAttached();
  await expect.poll(() => page.evaluate(() => history.scrollRestoration)).toBe("auto");
  expect(await topOf(page, 65)).toBeGreaterThan(720);
});

test("works between real pages too @engines", async ({ page }) => {
  await open(page, "Pages");
  const top = await goDown(page, 65);
  const address = page.url();
  await page.route(
    (url) => url.search !== "",
    (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html><h1>Coat 65</h1>" }),
  );
  await coat(page, 65).click();
  await expect(page.getByRole("heading", { name: "Coat 65" })).toBeVisible();
  await page.goBack();
  expect(page.url()).toBe(address);
  await expect.poll(() => topOf(page, 65)).toBeCloseTo(top, 0);
  await expect.poll(() => page.evaluate(() => history.scrollRestoration)).toBe("auto");
  expect(await topOf(page, 65)).toBeCloseTo(top, 0);
});
