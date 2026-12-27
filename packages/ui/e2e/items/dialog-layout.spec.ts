import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const load = fixture("../items/dialog-layout.fixture");

test.use({ contextOptions: { reducedMotion: "reduce" } });

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It has no box");
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
}

async function show(page: Page, name: string, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await load(page);
  await page.getByRole("button", { name, exact: true }).click();
  const dialog = page.getByRole("dialog", { name });
  await expect(dialog).toBeVisible();
  return { dialog, body: dialog.locator("[data-slot=dialog-body]") };
}

/** Whether the body shows a line at its upper and at its lower edge. */
const lines = (body: Locator) =>
  body.evaluate((el) => {
    const { borderTopColor, borderBottomColor } = getComputedStyle(el);
    return [borderTopColor, borderBottomColor].map((color) => !/(, 0\)|\/ 0\))$/.test(color));
  });

test("the buttons stay in view over 200 lines on a small phone, and the page doesn't scroll", async ({
  page,
}) => {
  const { dialog, body } = await show(page, "Long", 360, 640);
  const before = await box(dialog.getByRole("button", { name: "Done" }));
  expect(before.bottom).toBeLessThanOrEqual(640);
  await body.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect(dialog.getByText("Line 200")).toBeInViewport();
  expect(await box(dialog.getByRole("button", { name: "Done" }))).toEqual(before);
  await expect(dialog.getByRole("heading", { name: "Long" })).toBeInViewport();
});

test("a line stands towards the body only while there is more that way", async ({ page }) => {
  const { body } = await show(page, "Long", 1024, 600);
  await expect.poll(() => lines(body)).toEqual([false, true]);
  await body.evaluate((el) => el.scrollTo(0, 500));
  await expect.poll(() => lines(body)).toEqual([true, true]);
  await body.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect.poll(() => lines(body)).toEqual([true, false]);
});

test("the keyboard scrolls a body with nothing to focus, and passes one that fits", async ({
  page,
}) => {
  const { dialog, body } = await show(page, "Long", 1024, 600);
  const region = dialog.getByRole("region", { name: "Long" });
  await region.focus();
  await page.keyboard.press("End");
  await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBeGreaterThan(1000);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Short" }).click();
  await expect(page.getByRole("dialog", { name: "Short" })).toBeVisible();
  await expect(page.getByRole("region")).toHaveCount(0);
});

test("a form round the body and the footer keeps the save button in view", async ({ page }) => {
  const { dialog } = await show(page, "Form", 360, 640);
  await expect(dialog.getByRole("button", { name: "Save" })).toBeInViewport({ ratio: 1 });
});

test("full takes a whole phone, and leaves a margin on a larger screen", async ({ page }) => {
  const { dialog } = await show(page, "Full", 375, 700);
  expect(await box(dialog)).toMatchObject({ x: 0, y: 0, width: 375, height: 700 });
  await page.setViewportSize({ width: 1200, height: 800 });
  const wide = await box(dialog);
  expect(wide.x).toBeGreaterThan(8);
  expect(wide.width).toBeGreaterThan(1100);
  expect(wide.height).toBeGreaterThan(700);
});

test("one at the top holds its upper edge while it grows", async ({ page }) => {
  const { dialog } = await show(page, "Top", 1024, 800);
  const before = await box(dialog);
  await dialog.getByRole("button", { name: "More" }).click();
  await expect(dialog.getByText("Line 6")).toBeVisible();
  const after = await box(dialog);
  expect(after.y).toBe(before.y);
  expect(after.height).toBeGreaterThan(before.height);
});

test("a high head and foot leave the body a place to read in, and the window scrolls to them", {
  tag: "@engines",
}, async ({ page }) => {
  const { dialog, body } = await show(page, "Tight 40", 320, 480);
  // 8rem.
  await expect.poll(async () => (await box(body)).height).toBeCloseTo(128, 0);
  const done = dialog.getByRole("button", { name: "Done" });
  await dialog.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect.poll(async () => (await box(done)).bottom).toBeLessThanOrEqual(480);
  await dialog.getByLabel("Note").focus();
  await expect(dialog.getByLabel("Note")).toBeInViewport({ ratio: 0.9 });
});

test("a short body gets no more room than it needs, also when it gets shorter", {
  tag: "@engines",
}, async ({ page }) => {
  const { body } = await show(page, "Tight 0", 320, 480);
  const height = async () => (await box(body)).height;
  const unseen = () => body.evaluate((el) => el.scrollHeight - el.clientHeight);
  // One field and the padding.
  await expect.poll(unseen).toBe(0);
  const short = await height();
  expect(short).toBeLessThan(60);
  await body.evaluate((el) => {
    el.insertAdjacentHTML("beforeend", '<div id="more" style="height:300px"></div>');
  });
  await expect.poll(height).toBeCloseTo(128, 0);
  await body.evaluate((el) => el.querySelector("#more")?.remove());
  await expect.poll(height).toBeCloseTo(short, 0);
});
