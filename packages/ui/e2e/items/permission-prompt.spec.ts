import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import { needs } from "./engines.js";

const open = fixture("../items/permission-prompt.fixture");
const origin = "https://shops.test";

/** A page with a secure address, which nobody has to serve. */
async function openSecurely(page: Page) {
  await page.route(`${origin}/`, (route) => route.fulfill({ contentType: "text/html", body: "" }));
  await page.goto(`${origin}/`);
  await open(page);
}

/** What somebody sets in the browser's own window. */
async function answer(context: BrowserContext, page: Page, setting: "denied" | "prompt") {
  if (context.browser()?.browserType().name() !== "chromium") {
    await context.clearPermissions();
    // With a list that leaves it out Firefox answers with no, unless it has said yes before.
    if (setting === "denied") await context.grantPermissions([], { origin });
    return;
  }
  const browser = await context.newCDPSession(page);
  const { targetInfo } = await browser.send("Target.getTargetInfo");
  await browser.send("Browser.setPermission", {
    // Without it, it is about another window.
    browserContextId: targetInfo.browserContextId,
    permission: { name: "geolocation" },
    setting,
    origin,
  });
}

const prompt = (page: Page) => page.getByRole("region", { name: "Know what is near" });

test("a page without a secure address says so", async ({ page }) => {
  await page.route("http://shops.test/", (route) =>
    route.fulfill({ contentType: "text/html", body: "" }),
  );
  await page.goto("http://shops.test/");
  await open(page);
  await expect(prompt(page)).toContainText("https");
});

test("follows the browser's settings while the page is open", async ({
  page,
  context,
  browserName,
}) => {
  needs("a permission taken back", browserName);
  await context.grantPermissions(["geolocation"], { origin });
  await openSecurely(page);
  await expect(page.getByText("Your location is known")).toBeVisible();
  await expect(prompt(page)).toHaveCount(0);

  await answer(context, page, "denied");
  await expect(prompt(page).getByRole("listitem").first()).toBeVisible();
  await answer(context, page, "prompt");
  await expect(prompt(page).getByRole("button", { name: "Allow" })).toBeVisible();
});

test("hands over the position after a press, and not before", async ({ page, context }) => {
  await context.setGeolocation({ latitude: 52.5, longitude: 13.4 });
  await answer(context, page, "prompt");
  await openSecurely(page);
  const allow = prompt(page).getByRole("button", { name: "Allow" });
  await expect(allow).toBeVisible();
  await expect(page.locator("output")).toBeEmpty();
  // The browser's question can't be pressed from here: the answer is there before it.
  await page.evaluate(() => {
    navigator.geolocation.getCurrentPosition = (done) =>
      setTimeout(() => done({ coords: { latitude: 52.5, longitude: 13.4 } } as never), 50);
  });
  await allow.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("output")).toHaveText("52.5, 13.4");
  await expect(prompt(page)).toHaveCount(0);
});

test("the focus is on the help after a no", async ({ page, context }) => {
  await answer(context, page, "prompt");
  await openSecurely(page);
  await page.evaluate(() => {
    navigator.geolocation.getCurrentPosition = (_, fail) =>
      setTimeout(() => fail?.({ code: 1, message: "User denied Geolocation" } as never), 50);
    const query = navigator.permissions.query.bind(navigator.permissions);
    navigator.permissions.query = async (name) =>
      Object.assign(new EventTarget(), { ...(await query(name)), state: "denied" }) as never;
  });
  await prompt(page).getByRole("button", { name: "Allow" }).click();
  await expect(prompt(page).getByRole("note")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(prompt(page).getByRole("button", { name: "Got it" })).toBeFocused();
});

test("a dialog gives the focus back to what opened it", async ({ page, context }) => {
  await answer(context, page, "prompt");
  await openSecurely(page);
  const opener = page.getByRole("button", { name: "Find shops" });
  await opener.click();
  const dialog = page.getByRole("dialog", { name: "Shops near you" });
  await expect(dialog.getByRole("button", { name: "Allow" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});
