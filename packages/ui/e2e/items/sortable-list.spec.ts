import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./sortable-list.fixture.js";

const open = fixture("../items/sortable-list.fixture");
const everywhere = { tag: "@engines" };

const handleOf = (within: Locator, item: string) =>
  within.getByRole("button", { name: `Reorder ${item}`, exact: true });
const itemOf = (within: Locator, item: string) => within.locator(`li[data-id="${item}"]`);
const orderOf = (list: Locator) =>
  list
    .locator("li")
    .evaluateAll((items) => items.map((item) => (item as HTMLElement).dataset.id).join(" "));
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It has no box");
  return box;
};
const take = async (page: Page, what: Locator) => {
  const { x, y, width, height } = await boxOf(what);
  const [left, top] = [x + width / 2, y + height / 2];
  await page.mouse.move(left, top);
  await page.mouse.down();
  await page.mouse.move(left, top + 6, { steps: 2 });
  return { x: left, y: top };
};
/** Where the gap is drawn, in px of the window. */
const gapOf = (list: Locator) =>
  list.evaluate((list) => {
    const { top, height } = getComputedStyle(list, "::before");
    return {
      y: list.getBoundingClientRect().top + Number.parseFloat(top),
      height: Number.parseFloat(height),
    };
  });

test("drops an item in the gap it was shown, once", everywhere, async ({ page }) => {
  await open(page);
  const plain = page.getByTestId("plain");
  await itemOf(plain, "a").getByRole("textbox").fill("kept");
  const { x, y } = await take(page, handleOf(plain, "a"));
  await page.mouse.move(x, y + 130, { steps: 5 });
  const gap = await gapOf(plain.getByRole("list"));
  await page.mouse.up();
  expect(await orderOf(plain)).toBe("b c a d");
  expect(await page.evaluate(() => window.orders)).toEqual(["b c a d"]);
  await expect.poll(async () => (await boxOf(itemOf(plain, "a"))).y).toBeCloseTo(gap.y, 0);
  expect((await boxOf(itemOf(plain, "a"))).height).toBeCloseTo(gap.height, 0);
  await expect(itemOf(plain, "a").getByRole("textbox")).toHaveValue("kept");
  await expect(page.getByRole("menu")).toHaveCount(0);
});

test("goes round an item that stays in the middle", everywhere, async ({ page }) => {
  await open(page);
  const fixed = page.getByTestId("fixed");
  const before = await boxOf(itemOf(fixed, "b"));
  const { x, y } = await take(page, handleOf(fixed, "d"));
  await page.mouse.move(x, y - 200, { steps: 5 });
  // It never gives way, and nothing lies on it.
  expect(await boxOf(itemOf(fixed, "b"))).toEqual(before);
  await page.mouse.up();
  expect(await orderOf(fixed)).toBe("d b a c");
  // A drop eats the click that comes with it, so for a moment also that of a key.
  await page.waitForTimeout(100);

  await handleOf(fixed, "d").focus();
  await page.keyboard.press("Alt+ArrowDown");
  expect(await orderOf(fixed)).toBe("a b d c");
  await handleOf(fixed, "d").press("Enter");
  await expect(page.getByRole("menuitem")).toHaveText(["Move up", "Move down"]);
});

test("moves by the menu to an empty list, with the focus", everywhere, async ({ page }) => {
  await open(page);
  const group = page.getByTestId("group");
  await expect(group.getByText("Nothing here")).toBeVisible();
  await handleOf(group, "x").click();
  await page.getByRole("menuitem", { name: "Move to Two" }).click();
  expect(await orderOf(group.getByRole("list", { name: "Two" }))).toBe("x");
  await expect(handleOf(group, "x")).toBeFocused();
  await expect(group.getByText("Nothing here")).toHaveCount(0);
});

test("drops an item in an empty list, and gives it back", everywhere, async ({ page }) => {
  await open(page);
  const group = page.getByTestId("group");
  await group.scrollIntoViewIfNeeded();
  const [one, two] = [
    group.getByRole("list", { name: "One" }),
    group.getByRole("list", { name: "Two" }),
  ];
  for (const [from, to] of [
    [one, two],
    [two, one],
  ] as const) {
    const target = await boxOf(to);
    await take(page, handleOf(group, "y"));
    await page.mouse.move(target.x + 30, target.y + 12, { steps: 5 });
    await expect(to).toHaveAttribute("data-gap", "");
    await page.mouse.up();
    await expect(itemOf(from, "y")).toHaveCount(0);
    await expect(itemOf(to, "y")).toBeVisible();
    await page.waitForTimeout(250);
  }
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("scrolls a list whose items can be dragged", async ({ page }) => {
    await open(page);
    const long = page.getByTestId("long");
    const scroller = long.locator("[data-slot=sortable-list]");
    const { x, y } = await boxOf(itemOf(long, "m2"));
    const client = await page.context().newCDPSession(page);
    const finger = (type: "touchStart" | "touchMove" | "touchEnd", at = 0) =>
      client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x: x + 200, y: y + 20 - at }],
      });
    await finger("touchStart");
    for (let at = 10; at <= 80; at += 10) await finger("touchMove", at);
    await finger("touchEnd");
    await expect.poll(() => scroller.evaluate((box) => box.scrollTop)).toBeGreaterThan(30);
    expect(await page.evaluate(() => window.orders)).toEqual([]);
  });
});
