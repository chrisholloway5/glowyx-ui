import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("reasoning");

const line = (page: Page) => page.locator("[data-slot=reasoning-trigger]");
const thoughts = (page: Page) => page.locator("[data-slot=reasoning-content]");
const box = (page: Page) => page.locator("[data-slot=reasoning-window]");
const topOf = (locator: Locator) =>
  locator.evaluate((element) => element.getBoundingClientRect().top);
/** Without a pointer that moves, or something would be under it. */
const end = (page: Page) => page.getByRole("button", { name: "End" }).dispatchEvent("click");

for (const scene of ["Box", "BoxWithoutAnchor", "WholePage", "InConversation"]) {
  // Firefox warns of every scrollbar that a page draws itself, as a Conversation does.
  const engines = scene === "InConversation" ? "" : " @engines";
  test(`${scene}: what one reads stays in its place when it folds above${engines}`, async ({
    page,
  }) => {
    await open(page, scene);
    const read = page.getByText("Answer 30.", { exact: true });
    await expect(thoughts(page)).toHaveCount(1);
    await read.evaluate((element) =>
      element.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    const before = await topOf(read);
    expect(await topOf(line(page))).toBeLessThan(0);
    await end(page);
    await expect(line(page)).toHaveAttribute("aria-expanded", "true");
    await expect(thoughts(page)).toHaveCount(0);
    await expect.poll(async () => Math.abs((await topOf(read)) - before)).toBeLessThan(1.5);
  });
}

test("where the line is in view, it folds in front of the reader's eyes @engines", async ({
  page,
}) => {
  await open(page, "Box");
  const answer = page.getByText("Answer 0.", { exact: true });
  await line(page).evaluate((element) =>
    element.scrollIntoView({ block: "start", behavior: "instant" }),
  );
  const { lineAt, answerAt } = { lineAt: await topOf(line(page)), answerAt: await topOf(answer) };
  await end(page);
  await expect(thoughts(page)).toHaveCount(0);
  expect(await topOf(line(page))).toBeCloseTo(lineAt, 0);
  expect(await topOf(answer)).toBeLessThan(answerAt - 200);
});

test("the window follows the last words, and keeps its height as the thinking ends @engines", async ({
  page,
}) => {
  await open(page, "Grows");
  const more = page.getByRole("button", { name: "More" });
  await more.click();
  await expect(box(page)).toContainText("Thought 22.");
  const left = () =>
    box(page).evaluate(
      (element) => element.scrollHeight - element.clientHeight - element.scrollTop,
    );
  await expect.poll(left).toBeLessThan(1);
  await more.click();
  await expect(box(page)).toContainText("Thought 42.");
  await expect.poll(left).toBeLessThan(1);
  expect(await box(page).evaluate((element) => element.clientHeight)).toBe(256);

  // Whoever is in it stays in it, and what is below it stays where it is.
  await box(page).click();
  const answer = page.getByText("The answer");
  const before = await topOf(answer);
  await end(page);
  await expect(line(page)).toHaveText(/Thought about it/);
  expect(await topOf(answer)).toBe(before);
  await page.waitForTimeout(1300);
  await expect(thoughts(page)).toHaveCount(1);

  // Opened again it is the whole text.
  await line(page).click();
  await expect(thoughts(page)).toHaveCount(0);
  await line(page).click();
  await expect
    .poll(() => box(page).evaluate((element) => element.clientHeight))
    .toBeGreaterThan(43 * 20);
});

test("whoever scrolls up in the window stays there, and it stays open @engines", async ({
  page,
}) => {
  await open(page, "Grows");
  const more = page.getByRole("button", { name: "More" });
  await more.click();
  await expect.poll(() => box(page).evaluate((element) => element.scrollTop)).toBeGreaterThan(200);
  await box(page).hover();
  await page.mouse.wheel(0, -150);
  const top = () => box(page).evaluate((element) => Math.round(element.scrollTop));
  await expect.poll(top).toBeLessThan(200);
  // A wheel may go on for a moment.
  await expect
    .poll(async () => {
      const before = await top();
      await page.waitForTimeout(120);
      return (await top()) - before;
    })
    .toBe(0);
  const at = await top();
  await more.dispatchEvent("click");
  await expect(box(page)).toContainText("Thought 42.");
  expect(await top()).toBe(at);
  await end(page);
  await page.waitForTimeout(1300);
  await expect(line(page)).toHaveAttribute("aria-expanded", "true");
});

test("Tab goes into the window, the arrow keys scroll it, and it stays open @engines", async ({
  page,
}) => {
  await open(page, "Grows");
  await page.getByRole("button", { name: "More" }).focus();
  await page.keyboard.press("Enter");
  await expect(box(page)).toContainText("Thought 22.");
  await expect(box(page)).toHaveAttribute("tabindex", "0");
  await page.keyboard.press("Tab");
  await expect(line(page)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("group", { name: "Thinking" })).toBeFocused();
  const before = await box(page).evaluate((element) => element.scrollTop);
  await page.keyboard.press("ArrowUp");
  await expect.poll(() => box(page).evaluate((element) => element.scrollTop)).toBeLessThan(before);
  await end(page);
  await page.waitForTimeout(1300);
  await expect(box(page)).toBeFocused();
});

test("Enter and Space fold it, and it doesn't open again by itself @engines", async ({ page }) => {
  await open(page, "Grows");
  await expect(line(page)).toHaveAttribute("aria-expanded", "true");
  await line(page).focus();
  await page.keyboard.press("Enter");
  await expect(thoughts(page)).toHaveCount(0);
  await page.getByRole("button", { name: "More" }).click();
  await expect(line(page)).toHaveAttribute("aria-expanded", "false");
  await line(page).focus();
  await page.keyboard.press("Space");
  await expect(box(page)).toContainText("Thought 22.");
});

test("the line has one height in all states @engines", async ({ page }) => {
  await open(page, "Heights");
  const heights = (variant: string) =>
    page
      .getByTestId(variant)
      .locator("[data-slot=reasoning]")
      .evaluateAll((all) => [...new Set(all.map((each) => each.getBoundingClientRect().height))]);
  expect(await heights("line")).toEqual([28]);
  expect(await heights("card")).toEqual([40]);
});

test("words without a place to break stay in a narrow column @engines", async ({ page }) => {
  await open(page, "Narrow");
  const column = page.getByTestId("column");
  const wide = await column.evaluate((element) => {
    const { right } = element.getBoundingClientRect();
    return [...element.querySelectorAll("*")]
      .filter((each) => each.getBoundingClientRect().right > right + 0.5)
      .map((each) => each.getAttribute("data-slot") ?? each.tagName);
  });
  expect(wide).toEqual([]);
});
