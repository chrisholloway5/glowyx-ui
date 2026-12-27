import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("quick-exit");

const weather = "https://weather.example.org/";
const exit = (page: Page) => page.getByRole("link", { name: "Leave this page" });

/** The other page, which answers only when it is let. */
async function slowWeather(page: Page) {
  let answer = () => {};
  const waiting = new Promise<void>((resolve) => {
    answer = resolve;
  });
  await page.route(`${weather}**`, async (route) => {
    await waiting;
    await route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><title>Weather</title><link rel="icon" href="data:,">Sunny',
    });
  });
  return answer;
}

test("leads away before there is a script", async ({ page }) => {
  (await slowWeather(page))();
  await open(page, "Plain", { hydrate: "never" });
  await exit(page).click();
  await expect(page.getByText("Sunny")).toBeVisible();
});

test("the page is gone at once, also on a slow network, and Back doesn't lead to it", {
  tag: "@engines",
}, async ({ page }) => {
  const answer = await slowWeather(page);
  await open(page, "Plain");
  const here = page.url();
  // The page says itself what it shows one frame later: Playwright waits for the next page by then.
  await page.evaluate(() => {
    const text = document.querySelector("p");
    const look = () => console.log(document.title, text?.getClientRects().length);
    document.addEventListener("click", () => requestAnimationFrame(look));
  });
  const seen = page.waitForEvent("console");
  await exit(page).click({ noWaitAfter: true });
  expect((await seen).text()).toBe("New tab 0");
  answer();
  await expect(page.getByText("Sunny")).toBeVisible();
  await page.goBack();
  // One browser goes back to its empty tab from here, and another has nothing to go back to.
  expect(page.url()).not.toBe(here);
});

for (const way of ["click", "keys"] as const) {
  test(`stands over an open dialog, whose keys it hears too: ${way}`, async ({ page }) => {
    (await slowWeather(page))();
    await open(page, "WithDialog");
    await page.getByRole("button", { name: "Write to us" }).click();
    await expect(page.getByRole("textbox", { name: "Message" })).toBeFocused();
    // By its role, so it is there for a screen reader as well.
    await expect(exit(page)).toBeInViewport({ ratio: 1 });
    if (way === "click") await exit(page).click();
    else for (let i = 0; i < 3; i++) await page.keyboard.press("Shift");
    await expect(page.getByText("Sunny")).toBeVisible();
  });
}
