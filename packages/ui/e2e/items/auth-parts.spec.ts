import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("auth-parts");

test.describe("on a small phone, with the keyboard open", () => {
  test.use({ viewport: { width: 320, height: 400 } });

  test("starts at the title and scrolls to the end", async ({ page }) => {
    await open(page, "Basic");
    await page.evaluate(() => window.scrollTo(0, 0));
    const title = page.getByRole("heading", { name: "Sign in to Tolmere" });
    await expect(title).toBeInViewport({ ratio: 1 });
    const legal = page.getByRole("link", { name: "privacy notes" });
    await legal.scrollIntoViewIfNeeded();
    await expect(legal).toBeInViewport({ ratio: 1 });
  });

  test("keeps the button of a short form in view, on a page without a frame", async ({ page }) => {
    await open(page, "Identity");
    await expect(page.getByRole("button", { name: "Go on" })).toBeInViewport({ ratio: 1 });
    const panel = page.locator("[data-slot=auth-panel]").first();
    await expect(panel).toHaveCSS("border-top-width", "0px");
    expect(await panel.boundingBox()).toMatchObject({ x: 16, width: 288 });
  });

  test("breaks a long word for another address, and keeps it in the panel", async ({ page }) => {
    await open(page, "Identity");
    const change = page.locator("[data-slot=auth-identity-change]").first();
    await change.evaluate((one) => {
      one.textContent = "Kontoinhaberwechselmöglichkeiten".repeat(2);
    });
    const { x = 0, width = 0 } = (await change.boundingBox()) ?? {};
    expect(x + width).toBeLessThanOrEqual(304);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });

  test("keeps the ground of the panel over a picture", async ({ page }) => {
    await open(page, "Start");
    await expect(page.locator("[data-slot=auth-panel]")).toHaveCSS("border-top-width", "1px");
  });
});

test.describe("on a desktop", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("has a panel of its width in the middle, or at the start", async ({ page }) => {
    await open(page, "Basic");
    const panel = page.locator("[data-slot=auth-panel]");
    const middle = await panel.boundingBox();
    expect(middle).toMatchObject({ x: 464, width: 352 });
    // As much room above it all as below.
    const content = await page.locator("[data-slot=auth-page-content]").boundingBox();
    expect(content?.y).toBeCloseTo(900 - (content?.y ?? 0) - (content?.height ?? 0), 0);
    await open(page, "Start");
    expect(await panel.boundingBox()).toMatchObject({ x: 48, width: 416 });
  });

  test("gives a message room when it comes, and none before", async ({ page }) => {
    await open(page, "Identity");
    const form = page.locator("form");
    const identity = page.locator("[data-slot=auth-identity]").first();
    const start = (await form.boundingBox())?.y ?? 0;
    expect((await identity.boundingBox())?.y).toBe(start);
    await page.getByRole("textbox", { name: "Password" }).fill("wrong");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("alert").first()).toHaveText(
      /The password of ada.berg@example.com is wrong/,
    );
    await expect(page.getByRole("textbox", { name: "Password" })).toBeFocused();
    const moved = (await identity.boundingBox())?.y ?? 0;
    expect(moved - ((await form.boundingBox())?.y ?? 0)).toBeGreaterThan(40);
  });
});
