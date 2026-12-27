import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const tag = "@engines";
const show = { id: "food-checkout", show: "block" };

const part = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const row = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp(`^${name}`) });
const last = (page: Page) => page.getByRole("button", { name: /^Order, / });
const bottom = async (page: Page) => {
  const { y = 0, height = 0 } = (await last(page).boundingBox()) ?? {};
  return y + height;
};

async function open(page: Page, width: number, height: number, props = {}) {
  await page.setViewportSize({ width, height });
  await openPiece(page, show, { props });
}

test("orders the usual with one press on a phone, without a scroll", { tag }, async ({ page }) => {
  await open(page, 390, 640);
  await expect(last(page)).toBeInViewport({ ratio: 1 });
  expect(await bottom(page)).toBeLessThanOrEqual(640);
  await last(page).click();
  const thanks = page.getByRole("heading", { name: "The kitchen has your order" });
  await expect(thanks).toBeFocused();
  await expect(thanks).toBeInViewport();
  await expect(page.getByText("It is with you at about 19:25. Its number is 72.")).toBeVisible();
  await expect(page.getByText(/Nothing goes to the kitchen before/)).toBeHidden();
});

test("opens a part from its row, and gives the focus back", { tag }, async ({ page }) => {
  await open(page, 390, 700);
  await expect(part(page, "Where it goes").getByRole("radio")).toHaveCount(0);
  await row(page, "Where it goes").click();
  const sheet = page.getByRole("dialog", { name: "Where it goes" });
  await sheet.getByRole("radio", { name: /Work/ }).click();
  await sheet.getByRole("button", { name: "Done" }).click();
  await expect(sheet).toBeHidden();
  await expect(row(page, "Where it goes Rua da Palmeira 31")).toBeFocused();

  // What was set is still there where the parts are cards.
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(part(page, "Where it goes").getByRole("radio", { name: /Work/ })).toBeChecked();
});

test("keeps a sheet open until its fields are right", { tag }, async ({ page }) => {
  await open(page, 390, 700, { usual: null });
  await last(page).click();
  const sheet = page.getByRole("dialog", { name: "Where it goes" });
  await sheet.getByRole("radio", { name: "Another address" }).click();
  await sheet.getByRole("button", { name: "Done" }).click();
  await expect(sheet.getByLabel("Street and number")).toBeFocused();
  await expect(sheet.getByText("Enter the street and the number.")).toBeVisible();
  await page.keyboard.type("Rua Nova 7");
  await sheet.getByLabel("Postcode and town").fill("1100-990 Lisbon");
  await sheet.getByLabel("Your name").fill("Ines Farrow");
  await sheet.getByLabel("Phone").fill("+351 210 555 078");
  await page.keyboard.press("Enter");
  await expect(sheet).toBeHidden();
  await expect(row(page, "Where it goes Rua Nova 7")).toBeVisible();
  await last(page).click();
  await expect(page.getByRole("dialog", { name: "How you pay" })).toBeVisible();
});

test("leads to the first empty field where the parts are cards", { tag }, async ({ page }) => {
  await open(page, 1280, 700, { usual: null, places: [] });
  await page.mouse.wheel(0, 500);
  await last(page).click();
  const street = page.getByLabel("Street and number");
  await expect(street).toBeFocused();
  await expect(street).toBeInViewport();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("keeps the sum in view beside long parts", { tag }, async ({ page }) => {
  await open(page, 1280, 700);
  await part(page, "How you pay").scrollIntoViewIfNeeded();
  await expect(last(page)).toBeInViewport({ ratio: 1 });
});

test("takes no press that was meant for the sum before the tip", { tag }, async ({ page }) => {
  await open(page, 1280, 900);
  const tip = part(page, "Tip for the rider");
  await tip.getByRole("radio", { name: "Another sum" }).click();
  await tip.getByRole("textbox", { name: "Your tip" }).click();
  await page.keyboard.type("2");
  // The press is what ends the typing: the button still said the sum without the tip as the hand went down.
  await last(page).click();
  await expect(last(page)).toHaveText("Order, €40.20");
  // Not by its words alone: they are read out from an element of their own as well.
  await expect(
    page.locator("[data-slot=inline-message-text]", { hasText: "It comes to €40.20 now." }),
  ).toBeVisible();
  await expect(page.getByText("One moment, we are asking the kitchen.")).toHaveCount(0);
  await page.waitForTimeout(600);
  await expect(last(page)).toHaveText("Order, €40.20");
  await last(page).click();
  await expect(page.getByRole("heading", { name: "The kitchen has your order" })).toBeVisible();
});

test("asks once more for the same order, and lets nothing be changed until then", { tag }, async ({
  page,
}) => {
  await open(page, 1280, 900);
  const where = part(page, "Where it goes");
  await where.getByRole("textbox", { name: /A note for the rider/ }).fill("offline");
  await last(page).click();
  const again = page.getByRole("button", { name: "Ask once more" });
  await expect(again).toBeVisible();
  await expect(page.getByText(/the same order is never cooked twice/).first()).toBeVisible();
  // Nothing in the parts takes a press or the focus.
  await expect(page.locator("[inert] [data-part=where]")).toHaveCount(1);
  await page.keyboard.press("Shift+Tab");
  expect(await page.evaluate(() => document.activeElement?.closest("[data-part]") === null)).toBe(
    true,
  );
  await again.click();
  await expect(page.getByRole("heading", { name: "The kitchen has your order" })).toBeFocused();
});

test("puts the focus on what has run out, and then on what comes instead", { tag }, async ({
  page,
}) => {
  await open(page, 390, 700);
  await row(page, "Where it goes").click();
  await page.getByRole("textbox", { name: /A note for the rider/ }).fill("sold out");
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await last(page).click();
  const title = page.getByRole("heading", { name: "Something changed in the kitchen" });
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport();
  await page.getByRole("button", { name: "Take Almond cake, €5.80" }).click();
  await expect(page.getByText("Almond cake comes along in its place.")).toBeFocused();
  await expect(last(page)).toHaveText("Order, €38.80");
});

test("goes by the clock, and says when a chosen time is over", { tag }, async ({ page }) => {
  await page.clock.install({ time: new Date("2026-10-09T12:40:30+01:00") });
  await open(page, 1280, 900, { at: null });
  const when = part(page, "When");
  await expect(when.getByText("at about 13:25", { exact: true })).toBeVisible();
  await when.getByRole("radio", { name: "At a time of your choice" }).click();
  await when.getByRole("radio", { name: "13:30" }).click();
  await page.clock.runFor(16 * 60_000);
  await expect(when.getByRole("alert")).toHaveText(/13:30 can’t be done any more\./);
  await when.getByRole("button", { name: "Take 13:45" }).click();
  await expect(when.getByRole("radio", { name: "13:45" })).toBeChecked();
});

test("gives the telephone to a browser without scripts", { tag }, async ({ browser, page }) => {
  await open(page, 390, 700);
  const plain = await withoutScripts(browser, page);
  await expect(plain.getByText(/Ordering here needs JavaScript/)).toBeVisible();
  await expect(plain.getByRole("link", { name: "+351 210 555 019" })).toBeVisible();
  await expect(plain.getByRole("button")).toHaveCount(0);
  await plain.context().close();
});
