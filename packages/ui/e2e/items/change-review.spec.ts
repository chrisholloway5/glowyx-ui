import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("change-review");

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const text = (page: Page) => page.locator("[data-slot=change-review-text]");
const pair = (page: Page) => page.locator("[data-current] [data-slot=change-review-actions]");

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It isn't drawn.");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
}
/** The lines of the change that people look at, as the browser draws them. */
const linesOf = (page: Page) =>
  page
    .locator("[data-current]")
    .evaluate((element) =>
      [...element.getClientRects()]
        .filter(({ width }) => width > 0)
        .map(({ left, right, top, bottom }) => ({ left, right, top, bottom })),
    );
/** To the pixel, whichever way a browser rounds a half. */
const expectNear = (value: number, wanted: number) =>
  expect(Math.abs(value - wanted), `${value} is ${wanted}`).toBeLessThanOrEqual(1);

test("puts its buttons below the change, and never beside the text @engines", async ({ page }) => {
  await open(page, "Short");
  await expect(pair(page)).toHaveCount(0);
  await page.locator("ins", { hasText: "will" }).click();
  const [line] = await linesOf(page);
  const box = await boxOf(pair(page));
  expectNear(box.x, line?.left ?? 0);
  expectNear(box.y, (line?.bottom ?? 0) + 4);
  await expect(button(page, "Accept change 1")).toBeFocused();

  // Wherever the words stand in their line.
  const area = await boxOf(text(page));
  for (const at of [2, 3]) {
    await page.keyboard.press("F7");
    await expect(button(page, `Accept change ${at}`)).toBeFocused();
    const { x, right, y } = await boxOf(pair(page));
    expect(x).toBeGreaterThanOrEqual(area.x);
    expect(right).toBeLessThanOrEqual(area.right + 1);
    expectNear(y, ((await linesOf(page)).at(-1)?.bottom ?? 0) + 4);
  }

  // It is the way to have the whole text in sight again.
  await text(page).click({ position: { x: 5, y: 5 } });
  await expect(pair(page)).toHaveCount(0);
});

test("goes above a change where a long reason has no room below @engines", async ({ page }) => {
  await open(page, "Reasons");
  await button(page, "Previous change").click();
  await expect(page.getByText("One v is enough.")).toBeInViewport({ ratio: 1 });
  const [line] = await linesOf(page);
  const box = await boxOf(pair(page));
  expectNear(box.bottom, (line?.top ?? 0) - 4);
  const area = await boxOf(text(page));
  expect(box.x).toBeGreaterThanOrEqual(area.x);
  expect(box.right).toBeLessThanOrEqual(area.right + 1);
});

test("is decided by keyboard alone, to the text it hands on @engines", async ({ page }) => {
  await open(page, "Short");
  // Not from the start: Safari has no Tab stops on buttons unless somebody has asked for them.
  await button(page, "Accept change 1").focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Accept change 2")).toBeFocused();
  await expect(page.getByRole("group", { name: "Change 1 of 3, accepted" })).toHaveCount(1);
  await page.keyboard.press("F7");
  await button(page, "Reject change 3").focus();
  await page.keyboard.press("Space");
  await expect(button(page, "Reject change 2")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.getByText("All decided")).toBeVisible();
  await button(page, "Done").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("text")).toHaveText(
    "The gate will be locked from the first of November. If you need a key, please get in touch with Marta before the end of October.",
  );
});

test("has one stop for Tab in the text, then the bar", async ({ page }) => {
  await open(page, "Short");
  await page.keyboard.press("Tab");
  await expect(button(page, "Accept change 1")).toBeFocused();
  await expect(pair(page)).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(button(page, "Reject change 1")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button(page, "Previous change")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("[data-slot=tooltip-content][data-open]")).toHaveText(
    /Next change\s*F7/,
  );
  await page.keyboard.press("End");
  await expect(button(page, "Done")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button(page, "After")).toBeFocused();
});

test("brings the next change into view, clear of the bar @engines", async ({ page }) => {
  await open(page, "Long");
  const bar = page.getByRole("toolbar", { name: "Changes" });
  // It is in sight from the start, although the text goes on far below.
  await expect(bar).toBeInViewport({ ratio: 1 });
  const height = page.viewportSize()?.height ?? 0;
  for (const at of [1, 2, 3, 6]) {
    if (at === 6) {
      await button(page, "Next change").click();
      await button(page, "Next change").click();
    }
    await button(page, "Next change").click();
    await expect(button(page, `Accept change ${at}`)).toBeFocused();
    await expect(pair(page)).toBeInViewport({ ratio: 1 });
    expect((await boxOf(pair(page))).bottom).toBeLessThanOrEqual((await boxOf(bar)).y);
    expect((await boxOf(bar)).bottom).toBeLessThanOrEqual(height);
  }
  // Round the end.
  await page.keyboard.press("F7");
  await expect(button(page, "Accept change 1")).toBeFocused();
  await expect(pair(page)).toBeInViewport({ ratio: 1 });
});

test("reads both versions to a screen reader", async ({ page }) => {
  await open(page, "Short");
  await expect(button(page, "Accept change 2")).toHaveAccessibleDescription(
    "removed: the first of added: 1",
  );
  await expect(page.getByRole("group", { name: "Change 2 of 3" })).toMatchAriaSnapshot(`
    - group "Change 2 of 3":
      - deletion: "removed: the first of"
      - insertion: "added: 1"
      - button "Accept change 2"
      - button "Reject change 2"
  `);
});

test("leaves its hidden words and buttons out of what people mark @engines", async ({ page }) => {
  await open(page, "Short");
  await button(page, "Next change").click();
  const marked = await text(page).evaluate((element) => {
    getSelection()?.selectAllChildren(element);
    return String(getSelection());
  });
  expect(marked).not.toMatch(/removed|added|Accept/);
  expect(marked).toContain("will be locked from");
});

test("lets people mark the words of a change with the mouse @engines", async ({ page }) => {
  await open(page, "Short");
  const box = await boxOf(page.locator("del", { hasText: "is going to" }));
  await page.mouse.move(box.x + 3, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.right - 3, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  await expect(pair(page)).toHaveCount(0);
  expect(await page.evaluate(() => String(getSelection()))).toMatch(/s going t/);
});

test("has two columns where there is room, and one where there isn't @engines", async ({
  page,
}) => {
  await open(page, "Side");
  const row = page.locator("[data-slot=change-review-row]").nth(1);
  const [left, right] = [row.locator("> *").nth(0), row.locator("> *").nth(1)];
  await expect(page.getByText("Before", { exact: true })).toBeVisible();
  const [before, after] = [await boxOf(left), await boxOf(right)];
  expect(after.x).toBeGreaterThan(before.right);
  expectNear(before.y, after.y);
  await expect(left).toHaveText(/There are\s+removed:\s+fifteen of us/);
  await expect(right.locator("ins")).toHaveText(/twenty/);
  // What goes is in the first column to see, and in the second to hear.
  expect((await boxOf(right.locator("[data-slot=change-review-gone]"))).width).toBeLessThan(2);

  await open(page, "SideInLittleRoom");
  await expect(page.getByText("Before", { exact: true })).toBeHidden();
  await expect(row.locator("> *").nth(0)).toBeHidden();
  await expect(row.locator("> *").nth(1).locator("del")).toBeVisible();
});

test("changes the view from the bar, and stays at the change @engines", async ({ page }) => {
  await open(page, "Side");
  await button(page, "Next change").click();
  await button(page, "Next change").click();
  await button(page, "Accept change 2").click();
  await expect(page.getByText("1 of 2")).toBeVisible();
  await button(page, "Result").click();
  await expect(text(page)).toHaveText(
    "The kitchen is open until ten.\n\nThere are twenty of us, and two sinks.\n\nGoodbye.",
  );
  await expect(button(page, "Next change")).toBeDisabled();
  await button(page, "In the text").click();
  await expect(page.getByText("1 of 2")).toBeVisible();
  await expect(pair(page)).toBeVisible();
});

test("goes from right to left with the text @engines", async ({ page }) => {
  await open(page, "Arabic");
  await button(page, "Next change").click();
  const [line] = await linesOf(page);
  const box = await boxOf(pair(page));
  expectNear(box.right, line?.right ?? 0);
  const [accept, reject] = [button(page, "Accept change 1"), button(page, "Reject change 1")];
  expect((await boxOf(accept)).x).toBeGreaterThan((await boxOf(reject)).x);
  // What was added stands to the left of what goes.
  const [gone, came] = [await boxOf(page.locator("del")), await boxOf(page.locator("ins"))];
  expect(came.right).toBeLessThanOrEqual(gone.x + 1);
});

test("breaks a long word, and has all of its bar in 220px @engines", async ({ page }) => {
  await open(page, "Narrow");
  await button(page, "Next change").click();
  const area = await boxOf(text(page));
  for (const part of [page.locator("ins"), pair(page), page.getByRole("toolbar")]) {
    const box = await boxOf(part);
    expect(box.x).toBeGreaterThanOrEqual(area.x - 1);
    expect(box.right).toBeLessThanOrEqual(area.right + 1);
  }
  await expect(button(page, "Done")).toBeVisible();
});

test("shows without colours what is pressed", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "Short");
  await button(page, "Next change").click();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Shift+F7");
  const [accept, reject] = [button(page, "Accept change 1"), button(page, "Reject change 1")];
  await expect(accept).toBeFocused();
  const fill = (locator: Locator) =>
    locator.evaluate((element) => getComputedStyle(element).backgroundColor);
  await expect.poll(async () => (await fill(accept)) !== (await fill(reject))).toBe(true);
});
