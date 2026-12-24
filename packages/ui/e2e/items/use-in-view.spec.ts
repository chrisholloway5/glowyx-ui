import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-in-view.fixture");
const tag = "@engines";

/** Long enough for an observer to have looked, and for a second one that it may have made. */
const looks = (page: Page) =>
  page.evaluate(async () => {
    for (let frame = 0; frame < 6; frame++) await new Promise(requestAnimationFrame);
  });

/** Scrolls so that this many px of the element's top show in its box. */
async function show(page: Page, name: string, px: number): Promise<void> {
  await page.getByTestId(name).evaluate((box, top) => box.scrollTo(0, top), 50 + px);
  await looks(page);
}

const says = (page: Page, name: string) => page.getByTestId(`${name}-says`);

/** Checks the last place where the answer is false, and the first where it is true. */
async function expectTurn(page: Page, name: string, before: number, after: number): Promise<void> {
  await show(page, name, before);
  await expect(says(page, name)).toHaveText("false");
  await show(page, name, after);
  await expect(says(page, name)).toHaveText("true");
  await show(page, name, before);
  await expect(says(page, name)).toHaveText("false");
}

test.beforeEach(async ({ page }) => {
  await open(page);
  await looks(page);
});

test("measures against the box, and its margin", { tag }, async ({ page }) => {
  await expectTurn(page, "any", -5, 5);
  await expectTurn(page, "near", -35, -25);
});

test("waits for the share of the element", { tag }, async ({ page }) => {
  await expectTurn(page, "half", 18, 21);
  await expectTurn(page, "whole", 37, 40);
});

test("lets an element larger than the box fill that share of it", { tag }, async ({ page }) => {
  await expectTurn(page, "tall", 45, 52);
  await expectTurn(page, "wide", 37, 40);
});

test("still finds an element that grew while it was being watched", { tag }, async ({ page }) => {
  await show(page, "half", 10);
  await page
    .getByTestId("half")
    .evaluate((box) => (box.children[1] as HTMLElement).style.setProperty("height", "4000px"));
  await looks(page);
  await expectTurn(page, "half", 45, 52);
});

test("sees an empty marker at the end of a list", { tag }, async ({ page }) => {
  await expectTurn(page, "end", -5, 5);
});

test("stays true for good with once", { tag }, async ({ page }) => {
  await show(page, "once", 20);
  await expect(says(page, "once")).toHaveText("true");
  await show(page, "once", -50);
  await expect(says(page, "once")).toHaveText("true");
  await expect(page.getByTestId("once-calls")).toHaveText("true");
});

test("calls back once for each change", { tag }, async ({ page }) => {
  for (const px of [10, 20, -20, 30]) await show(page, "any", px);
  await expect(page.getByTestId("any-calls")).toHaveText("true false true");
});

test("notices an element that mounts late, and that it goes away", { tag }, async ({ page }) => {
  const answer = page.getByTestId("late");
  const load = page.getByRole("button", { name: "Load" });
  await expect(answer).toHaveText("false");
  await load.click();
  await expect(answer).toHaveText("true");
  await load.click();
  await expect(answer).toHaveText("false");
});
