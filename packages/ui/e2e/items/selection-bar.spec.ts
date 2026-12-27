import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture, settled } from "../support.js";

const open = fixture("../items/selection-bar.fixture");

const all = ["Share", "Move", "Copy", "Tag", "Download", "Archive", "Delete"];

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It has no box");
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
}

const parts = (page: Page, id: string) => {
  const list = page.getByTestId(id);
  return {
    list,
    boxes: list.getByRole("checkbox"),
    bar: list.getByRole("toolbar"),
    more: list.getByRole("button", { name: "More actions" }),
    shown: () =>
      list
        .locator("[data-slot=selection-bar-item]")
        .evaluateAll((items) =>
          items
            .filter((item) => getComputedStyle(item).visibility !== "hidden")
            .map((item) => item.textContent),
        ),
  };
};

test("what doesn't fit is in the menu, in order, and comes back when there is room", async ({
  page,
}) => {
  await open(page);
  const { boxes, bar, more, shown } = parts(page, "panel");
  await boxes.first().check();
  await expect(more).toBeVisible();
  const inBar = await shown();
  await more.click();
  const items = page.getByRole("menuitem");
  await expect(items.first()).toBeVisible();
  expect(inBar.length).toBeLessThan(all.length);
  expect([...inBar, ...(await items.allTextContents())]).toEqual(all);

  // Escape closes the menu first, and only then clears.
  await page.keyboard.press("Escape");
  await expect(items).toHaveCount(0);
  await expect(bar).toBeVisible();
  await expect(more).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(bar).toHaveCount(0);
  await expect(boxes.first()).toBeFocused();

  await boxes.first().check();
  await expect(more).toBeVisible();
  await page.getByRole("button", { name: "Wider" }).click();
  await expect(more).toHaveCount(0);
  expect(await shown()).toEqual(all);
});

test("comes and gets wider without a loop that the browser reports", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  // Chromium and Firefox tell only the window about it.
  await page.addInitScript(() =>
    window.addEventListener("error", ({ message }) => console.error(message)),
  );
  await open(page);
  const { boxes, bar } = parts(page, "panel");
  await boxes.first().check();
  await settled(bar);
  await page.getByRole("button", { name: "Wider" }).click();
  await page.waitForTimeout(300);
  expect(errors).toEqual([]);
});

test("an action keeps the focus as its words get longer and shorter", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const { bar, more, shown } = parts(page, "words");
  const errors: string[] = [];
  page.on("pageerror", ({ message }) => errors.push(message));
  await settled(bar);
  const before = await box(bar);
  await bar.getByRole("button", { name: "Follow" }).focus();
  await page.keyboard.press("Enter");
  const long = bar.getByRole("button", { name: "Tell nobody about these any more" });
  await expect.poll(async () => (await box(bar)).width).toBeGreaterThan(before.width + 50);
  await page.waitForTimeout(200);
  await expect(long).toBeFocused();
  await expect(more).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await box(bar)).width).toBeCloseTo(before.width, 0);
  await expect(bar.getByRole("button", { name: "Follow" })).toBeFocused();
  expect(await shown()).toEqual(["Share", "Follow"]);
  expect(errors).toEqual([]);
});

test("an action goes into the menu and comes back as its words change, without a loop", {
  tag: "@engines",
}, async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.addInitScript(() =>
    window.addEventListener("error", ({ message }) => console.error(message)),
  );
  await page.setViewportSize({ width: 340, height: 700 });
  await open(page);
  const { bar, more, shown } = parts(page, "words");
  const long = "Tell nobody about these any more";
  await settled(bar);
  expect(await shown()).toEqual(["Share", "Follow"]);
  await bar.getByRole("button", { name: "Follow" }).click();
  await expect(more).toBeVisible();
  // Shorter in the menu: there is room for both again.
  await more.click();
  await page.getByRole("menuitem", { name: long }).click();
  await expect(more).toHaveCount(0);
  expect(await shown()).toEqual(["Share", "Follow"]);
  // Longer, and then a wider window.
  await bar.getByRole("button", { name: "Follow" }).click();
  await expect(more).toBeVisible();
  await page.setViewportSize({ width: 900, height: 700 });
  await expect(more).toHaveCount(0);
  expect(await shown()).toEqual(["Share", long]);
  await page.waitForTimeout(300);
  expect(errors).toEqual([]);
});

for (const way of ["mouse", "finger", "keyboard"] as const) {
  test(`the menu opens at the first press right after "Select all", by ${way}`, async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 800 },
      hasTouch: way === "finger",
      ...(baseURL && { baseURL }),
    });
    const page = await context.newPage();
    await open(page);
    const { boxes, bar, more, list, shown } = parts(page, "few");
    const press = async (locator: Locator) => {
      if (way === "finger") await locator.tap();
      else if (way === "mouse") await locator.click();
      else {
        await locator.focus();
        await page.keyboard.press("Enter");
      }
    };
    await boxes.first().check();
    await settled(bar);
    await expect(more).toBeVisible();
    await press(list.getByRole("button", { name: "Select all 3" }));
    await expect(list.locator("[data-slot=selection-bar-count]")).toHaveText("3 selected");
    // In Safari a press doesn't focus a button: "Select all" is gone at once, and all actions fit.
    if (await more.isVisible()) {
      await press(more);
      const items = page.getByRole("menuitem");
      await expect(items.last()).toHaveText("Delete");
      // Long enough for a button that goes when the press is over.
      await page.waitForTimeout(300);
      await expect(items.last()).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(items).toHaveCount(0);
      // Nothing moves as long as somebody is there.
      await expect(more).toBeFocused();
      await list.getByRole("button", { name: "Clear selection" }).focus();
    }
    await expect(more).toHaveCount(0);
    expect(await shown()).toEqual(["Approve", "Reject", "Delete"]);
    await expect(list.getByRole("button", { name: "Select all 3" })).toHaveCount(0);
    await context.close();
  });
}

test('a finger on an action right after "Select all" meets it', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 800 },
    hasTouch: true,
    ...(baseURL && { baseURL }),
  });
  const page = await context.newPage();
  await open(page);
  const { boxes, bar, list } = parts(page, "few");
  await boxes.first().check();
  await settled(bar);
  await list.getByRole("button", { name: "Select all 3" }).tap();
  const approve = list.getByRole("button", { name: "Approve" });
  await approve.evaluate((button) => {
    button.addEventListener("click", () => button.setAttribute("data-met", ""));
  });
  await approve.tap();
  await expect(approve).toHaveAttribute("data-met");
  await context.close();
});

test("nothing sticks out of it on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  const { boxes, bar, list } = parts(page, "panel");
  await boxes.first().check();
  await settled(bar);
  const pill = await box(bar);
  const cross = await box(list.getByRole("button", { name: "Clear selection" }));
  expect(cross.right).toBeLessThan(pill.right);
  expect(cross.width).toBe(32);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("the rows hold still when it comes at the top or in place of the head", async ({ page }) => {
  await open(page);
  for (const id of ["top", "head"]) {
    const { boxes, bar } = parts(page, id);
    const before = await box(boxes.last());
    await boxes.last().check();
    await expect(bar).toBeVisible();
    expect((await box(boxes.last())).y).toBe(before.y);
  }
});

test("the head that it stood in for can get the focus back", async ({ page }) => {
  await open(page);
  const { list, boxes, bar } = parts(page, "head");
  const sort = list.getByRole("button", { name: "Sort by name" });
  await sort.focus();
  await boxes.first().evaluate((box: HTMLInputElement) => box.click());
  // The head goes out of sight with the focus in it.
  await expect(bar.getByRole("button").first()).toBeFocused();
  await list.getByRole("button", { name: "Clear selection" }).click();
  await expect(sort).toBeFocused();
});

test("it sticks in view, and a focused row scrolls out from under it", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  await open(page);
  const { boxes, bar } = parts(page, "long");
  await boxes.first().focus();
  await page.keyboard.press("Space");
  await expect(bar).toBeVisible();
  await settled(bar);
  await expect(boxes.first()).toBeFocused();
  for (let i = 0; i < 20; i += 1) await page.keyboard.press("Tab");
  await expect(boxes.nth(20)).toBeFocused();
  await expect
    .poll(async () => (await box(boxes.nth(20))).bottom - (await box(bar)).y)
    .toBeLessThanOrEqual(0);
  expect((await box(bar)).bottom).toBeLessThanOrEqual(600);
});

test("a row that gets the focus in the gap under the bar comes out above it", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  await open(page);
  const { boxes, bar } = parts(page, "long");
  await boxes.first().focus();
  await page.keyboard.press("Space");
  await expect(bar).toBeVisible();
  await settled(bar);
  await boxes.nth(9).focus();
  await page.waitForTimeout(100);
  // The next one stands between the bar and the edge of the window, where the browser needn't scroll.
  const { bottom } = await box(boxes.nth(10));
  await page.evaluate((by) => window.scrollBy(0, by), Math.round(bottom) - 599);
  expect((await box(boxes.nth(10))).y).toBeGreaterThanOrEqual((await box(bar)).bottom);
  await page.keyboard.press("Tab");
  await expect(boxes.nth(10)).toBeFocused();
  await expect
    .poll(async () => (await box(boxes.nth(10))).bottom - (await box(bar)).y)
    .toBeLessThanOrEqual(0);
});

test("after a question that empties the selection the focus is in the list", async ({ page }) => {
  await open(page);
  const { boxes, bar, more } = parts(page, "panel");
  await boxes.nth(1).focus();
  await page.keyboard.press("Space");
  await more.click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Yes" }).click();
  await expect(bar).toHaveCount(0);
  await expect(boxes).toHaveCount(2);
  await expect(boxes.first()).toBeFocused();
});
