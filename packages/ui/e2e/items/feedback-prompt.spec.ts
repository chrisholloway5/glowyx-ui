import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/feedback-prompt.fixture");
/** Of one of the prompts on the page. */
const step = (page: Page, prompt: string, name: string) =>
  page.getByTestId(prompt).getByRole("radio", { name, exact: true });
const sent = (page: Page) => page.getByTestId("sent");

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It has no box");
  return found;
}

/** What a press at this distance from the middle of a step reaches. */
const reached = (step: Locator, x: number, y: number) =>
  step.evaluate(
    (el, [x, y]) => {
      const { left, top, width, height } = el.getBoundingClientRect();
      const hit = document.elementFromPoint(left + width / 2 + x, top + height / 2 + y);
      return hit !== null && el.contains(hit);
    },
    [x, y] as const,
  );

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("0 to 10 stand in two rows, wide enough for a finger, and nothing scrolls", async ({
    page,
  }) => {
    await open(page);
    const steps = page.getByTestId("score").getByRole("radio");
    await expect(steps).toHaveCount(11);
    const boxes = await Promise.all((await steps.all()).map(box));
    expect(new Set(boxes.map(({ y }) => Math.round(y))).size).toBe(2);
    for (const { x, width, height } of boxes) {
      expect(width).toBeGreaterThanOrEqual(40);
      expect(height).toBeGreaterThanOrEqual(40);
      expect(x + width).toBeLessThanOrEqual(320);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
  });

  test("five faces stay in one row", async ({ page }) => {
    await open(page);
    const boxes = await Promise.all(
      (await page.getByTestId("card").getByRole("radio").all()).map(box),
    );
    expect(new Set(boxes.map(({ y }) => Math.round(y))).size).toBe(1);
    for (const { width, height } of boxes) expect(Math.abs(width - height)).toBeLessThan(0.5);
  });

  test("a floating one has room to write in", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Ask me" }).click();
    const card = page.getByRole("region", { name: "How was it?" });
    await card.getByRole("radio", { name: "Very bad" }).click();
    await expect(card.getByRole("button", { name: "Send" })).toBeInViewport({ ratio: 1 });
  });
});

test("the second question comes below, and moves no button", async ({ page }) => {
  await open(page);
  const okay = step(page, "small", "Okay");
  const before = await box(okay);
  await okay.click();
  const why = page.getByTestId("small").getByRole("textbox", { name: "Why?" });
  await expect(why).toBeVisible();
  await expect(why).not.toBeFocused();
  expect(await box(okay)).toEqual(before);
  expect((await box(why)).y).toBeGreaterThan(before.y + before.height);
});

test("a small face takes a press of 40px", async ({ page }) => {
  await open(page);
  const okay = step(page, "small", "Okay");
  expect((await box(okay)).width).toBe(32);
  expect(await reached(okay, -19, 0)).toBe(true);
  expect(await reached(okay, 19, 0)).toBe(true);
  expect(await reached(okay, 0, 19)).toBe(true);
});

test("the arrow keys pass over answers, and the one they rest on is sent", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Tab");
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
  await expect(step(page, "score", "4")).toBeChecked();
  await expect(sent(page)).toBeEmpty();
  // The second question is there already, so the Tab key doesn't pass it by.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("checkbox", { name: "Slow" }).first()).toBeFocused();
  await expect(sent(page)).toHaveText("4");

  await step(page, "score", "4").focus();
  await page.keyboard.press("9");
  await expect(sent(page)).toHaveText("4, 9");
  await page.getByRole("textbox", { name: "Why?" }).fill("All in one place");
  await page.keyboard.press("Control+Enter");
  await expect(sent(page)).toHaveText("4, 9, 9 All in one place");
  await expect(page.locator("[data-slot=feedback-thanks]")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Next page" })).toBeFocused();
});

test("a floating one gives the focus back after its thanks", async ({ page }) => {
  await open(page);
  const ask = page.getByRole("button", { name: "Ask me" });
  await ask.focus();
  await page.keyboard.press("Enter");
  const card = page.getByRole("region");
  await expect(card).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await card.getByRole("button", { name: "Send" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: "Thanks for your feedback." })).toBeVisible();
  await expect(card).toHaveCount(0, { timeout: 10_000 });
  await expect(ask).toBeFocused();
});
