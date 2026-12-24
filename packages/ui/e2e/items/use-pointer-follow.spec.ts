import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

// What jsdom can't show, because it has no layout and sends focusout where Firefox and Safari don't.
const open = fixture("../items/use-pointer-follow.fixture");

const presence = (page: Page, card: string) =>
  expect.poll(async () => Number(await page.getByTestId(card).getAttribute("data-presence")));

/** How far the light of a card is from a point, in px. */
async function off(page: Page, card: string, x: number, y: number): Promise<number> {
  const light = await page.getByTestId(`${card}-light`).boundingBox();
  return light ? Math.hypot(light.x - x, light.y - y) : Number.NaN;
}

async function offFrom(page: Page, card: string, target: Locator): Promise<number> {
  const box = await target.boundingBox();
  return box ? off(page, card, box.x + box.width / 2, box.y + box.height / 2) : Number.NaN;
}

test("the light stays under the pointer when the page shifts, and goes out beside the card", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const before = await page.getByTestId("card").boundingBox();
  if (!before) throw new Error("The card has no box");
  const x = before.x + 100;
  await page.mouse.move(x, before.y + 120);
  await page.mouse.move(x, before.y + 130);
  await presence(page, "card").toBe(1);

  await page.getByRole("button", { name: "Notice" }).dispatchEvent("click");
  await expect(page.getByText("Something new")).toBeVisible();
  await page.waitForTimeout(300);
  await page.mouse.move(x, before.y + 160);
  await expect.poll(() => off(page, "card", x, before.y + 160)).toBeLessThan(1);

  // Where the card was, and is no longer.
  await page.waitForTimeout(300);
  await page.mouse.move(x, before.y + 50);
  await presence(page, "card").toBe(0);
});

test("a card that turns itself doesn't let go of a pointer at its edge", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const card = page.getByTestId("tilted");
  const box = await card.boundingBox();
  if (!box) throw new Error("The card has no box");
  const edge = box.x + box.width - 1;
  await page.mouse.move(edge, box.y + 100);
  await page.mouse.move(edge, box.y + 101);
  await presence(page, "tilted").toBe(1);
  // Turned, its box has another edge: further in than the pointer, but for WebKit, which says further out.
  const turned = await card.evaluate((el) => el.getBoundingClientRect().right);
  expect(Math.abs(turned - box.x - box.width)).toBeGreaterThan(1);
  await card.evaluate((el) => {
    el.dataset.least = "1";
  });
  for (let i = 0; i < 24; i++) {
    await page.mouse.move(edge, box.y + 90 + (i % 12));
    await page.waitForTimeout(50);
  }
  expect(await card.getAttribute("data-least")).toBe("1");
});

test("the light goes to what has the focus in a panel that has scrolled", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  for (const name of ["One", "Four", "Eight", "Two"]) {
    const item = page.getByRole("button", { name });
    await item.focus();
    // The panel scrolls to it by itself, but not in every engine when script moves the focus.
    await item.scrollIntoViewIfNeeded();
    await expect.poll(() => offFrom(page, "list", item)).toBeLessThan(1.5);
  }
});

test("the light goes out with a focused button that is taken away", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Dismiss" }).focus();
  await presence(page, "offer").toBe(1);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Dismiss" })).toHaveCount(0);
  await presence(page, "offer").toBe(0);
});

test("the light follows a focused field that an error line moves down", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const field = page.getByRole("textbox", { name: "Email" });
  await field.focus();
  await expect.poll(() => offFrom(page, "form", field)).toBeLessThan(1.5);
  const before = await field.boundingBox();
  await field.press("Enter");
  await expect(page.getByText("Enter a full address")).toBeVisible();
  expect((await field.boundingBox())?.y).toBe((before?.y ?? 0) + 80);
  await expect.poll(() => offFrom(page, "form", field)).toBeLessThan(1.5);
});
