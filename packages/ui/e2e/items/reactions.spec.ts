import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./reactions.fixture.js";

const open = fixture("../items/reactions.fixture");
const everywhere = { tag: "@engines" };

const reaction = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp(`^${name}, `) });
const sent = (page: Page) => page.evaluate(() => window.sent);

test("nothing slides under the pointer", everywhere, async ({ page }) => {
  await open(page);
  const before = await reaction(page, "Love").boundingBox();
  await reaction(page, "Like").click();
  await expect(reaction(page, "Like")).toHaveAccessibleName("Like, 0");
  // A 0 may be a little wider than a 1.
  const after = await reaction(page, "Love").boundingBox();
  expect(Math.abs((after?.x ?? 0) - (before?.x ?? 0))).toBeLessThan(5);
  // A second press takes it back, and doesn't reach the next one.
  await page.mouse.down();
  await page.mouse.up();
  expect(await sent(page)).toEqual(["like false", "like true"]);
  await reaction(page, "Like").click();
  await page.mouse.move(5, 5);
  await expect(reaction(page, "Like")).toHaveCount(0);
});

test("chooses in the picker with the keyboard", everywhere, async ({ page }) => {
  await open(page);
  const add = page.getByRole("button", { name: "Add a reaction" });
  await add.focus();
  await page.keyboard.press("Enter");
  const picker = page.getByRole("dialog", { name: "Add a reaction" });
  await expect(picker.getByRole("button", { name: "Like" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(picker.getByRole("button", { name: "Laugh" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(picker).toHaveCount(0);
  await expect(add).toBeFocused();
  await expect(reaction(page, "Laugh")).toHaveAttribute("aria-pressed", "true");
  expect(await sent(page)).toEqual(["laugh true"]);
});

test("shows who it was on hover, and keeps it up to date", everywhere, async ({ page }) => {
  await open(page);
  await reaction(page, "Love").hover();
  const names = page.locator("[data-slot=tooltip-content]");
  await expect(names).toHaveText("Ana Silva and 3 others");
  await reaction(page, "Love").click();
  await expect(names).toHaveText("You, Ana Silva and 3 others");
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("shows who it was after a long press, without choosing it", async ({ page }) => {
    await open(page);
    const box = await reaction(page, "Love").boundingBox();
    if (!box) throw new Error("It has no box");
    const client = await page.context().newCDPSession(page);
    const touchPoints = [{ x: box.x + 10, y: box.y + 10 }];
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints });
    const names = page.locator("[data-slot=tooltip-content]");
    await expect(names).toHaveText("Ana Silva and 3 others");
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(100);
    await expect(names).toBeVisible();
    expect(await sent(page)).toEqual([]);
    await page.touchscreen.tap(5, 300);
    await expect(names).toHaveCount(0);
    await reaction(page, "Love").tap();
    expect(await sent(page)).toEqual(["love true"]);
  });
});
