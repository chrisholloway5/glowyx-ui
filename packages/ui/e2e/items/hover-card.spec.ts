import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/hover-card.fixture");

const trigger = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const card = (page: Page, name: string) => page.getByRole("dialog", { name });
const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
};

test("the pointer may cross to the card, and closes it by leaving", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await trigger(page, "Mara").hover();
  const about = card(page, "About Mara");
  await expect(about).toBeVisible();
  const from = await box(trigger(page, "Mara"));
  const to = await box(about.getByRole("button", { name: "Message" }));
  await page.mouse.move(from.x + 5, from.y + from.height - 2);
  // Slantwise and with a stop on the way, in the gap between the two.
  await page.mouse.move(from.x + 8, from.y + from.height + 2);
  await page.waitForTimeout(100);
  await page.mouse.move(to.x + 5, to.y + 5, { steps: 10 });
  await page.waitForTimeout(400);
  await expect(about).toBeVisible();
  await page.mouse.move(600, 700, { steps: 5 });
  await expect(about).toBeHidden();
});

test("a press on a hovered card's trigger keeps it, and scrolling closes only the hovered one", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const about = card(page, "About Mara");
  await trigger(page, "Mara").hover();
  await expect(about).toBeVisible();
  await page.mouse.wheel(0, 30);
  await expect(about).toBeHidden();

  await page.mouse.move(600, 700);
  await trigger(page, "Mara").hover();
  await expect(about).toBeVisible();
  await page.waitForTimeout(600);
  await page.mouse.down();
  await page.mouse.up();
  await expect(about.getByRole("button", { name: "Follow" })).toBeFocused();
  await page.mouse.move(600, 700);
  await page.mouse.wheel(0, 30);
  await page.waitForTimeout(400);
  await expect(about).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(about).toBeHidden();
  await expect(trigger(page, "Mara")).toBeFocused();
});

test("Tab passes over the trigger, and closes a card at its end", async ({ page }) => {
  await open(page);
  await trigger(page, "Before").focus();
  await page.keyboard.press("Tab");
  await expect(trigger(page, "Mara")).toBeFocused();
  await page.waitForTimeout(300);
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.keyboard.press("Enter");
  await expect(card(page, "About Mara").getByRole("button", { name: "Follow" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(trigger(page, "Ada")).toBeFocused();
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("the focus comes back from a hovered card that goes after a press in it", async ({ page }) => {
  await open(page);
  await trigger(page, "Mara").hover();
  const about = card(page, "About Mara");
  await expect(about).toBeVisible();
  // At rest: Playwright scrolls the page for a button that moves, which closes a hovered card.
  await expect.poll(() => about.evaluate((el) => el.getAnimations().length)).toBe(0);
  await about.getByRole("button", { name: "Follow" }).click();
  await page.mouse.move(600, 700, { steps: 5 });
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(trigger(page, "Mara")).toBeFocused();
});

test("in a group only one card is open", async ({ page }) => {
  await open(page);
  await trigger(page, "Ada").hover();
  await expect(card(page, "About Ada")).toBeVisible();
  await trigger(page, "Ben").hover();
  await expect(card(page, "About Ben")).toBeVisible();
  await expect(card(page, "About Ada")).toBeHidden();
});

test("trying again keeps the focus in the card", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await trigger(page, "Order").focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Try again" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeFocused();
  await expect(card(page, "Order 2041")).toBeFocused();
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 640 } });

  test("a tap opens it and stays, and long words fit", async ({ page }) => {
    await open(page);
    await trigger(page, "Mara").tap();
    const about = card(page, "About Mara");
    await expect(about).toBeVisible();
    await expect.poll(() => about.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    await page.waitForTimeout(400);
    await expect(about).toBeVisible();
    expect(await about.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    const { x, width } = await box(about);
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(320);
    // The cover reaches the edges, and the picture half into the cover.
    const media = await box(about.locator("[data-slot=hover-card-media]"));
    const avatar = await box(about.locator("[data-slot=avatar]"));
    expect(media.width).toBeCloseTo(width - 2, 0);
    expect(media.y + media.height - avatar.y).toBeCloseTo(24, 0);
    await page.touchscreen.tap(160, 620);
    await expect(about).toBeHidden();
  });
});
