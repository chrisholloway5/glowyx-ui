import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const load = fixture("../items/drawer-layout.fixture");

test.use({
  contextOptions: { reducedMotion: "reduce" },
  viewport: { width: 1000, height: 600 },
});

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It has no box");
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
}

async function show(page: Page, button: string, name = button) {
  await load(page);
  await page.getByRole("button", { name: button }).click();
  const drawer = page.getByRole("dialog", { name });
  await expect(drawer).toBeVisible();
  // It takes the focus once it is open.
  await expect.poll(() => drawer.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  return drawer;
}

test("the page beside a drawer without a backdrop stays in use", async ({ page }) => {
  await show(page, "Row Ada", "Record Ada");
  await page.getByRole("button", { name: "Pressed 0" }).click();
  await expect(page.getByRole("button", { name: "Pressed 1" })).toBeFocused();
  await page.getByRole("button", { name: "Row Ben" }).click();
  const drawer = page.getByRole("dialog", { name: "Record Ben" });
  await expect(drawer).toBeVisible();

  // Escape in the page is the page's own. In the drawer it closes it.
  await page.keyboard.press("Escape");
  await expect(drawer).toBeVisible();
  await drawer.getByLabel("Note").click();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
});

test("the head and the foot stay while the body scrolls", async ({ page }) => {
  const drawer = await show(page, "Long");
  const done = drawer.getByRole("button", { name: "Done" });
  const before = await box(done);
  await drawer.locator("[data-slot=drawer-body]").evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect(drawer.getByText("Line 200")).toBeInViewport();
  expect(await box(done)).toEqual(before);
  await expect(drawer.getByRole("heading")).toBeInViewport();
});

for (const [side, outwards] of [
  ["right", -1],
  ["left", 1],
] as const) {
  test(`the inner edge of a drawer on the ${side} is dragged, within its limits`, async ({
    page,
  }) => {
    const drawer = await show(page, `Sized ${side}`, "Sized");
    const edge = drawer.getByRole("separator", { name: "Change width" });
    expect((await box(drawer)).width).toBe(400);
    const grip = await box(edge);
    const [x, y] = [grip.x + grip.width / 2, 300];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + outwards * 50, y, { steps: 5 });
    await expect.poll(async () => (await box(drawer)).width).toBeCloseTo(450, 0);
    await expect(drawer.getByRole("status").first()).toBeEmpty();
    await page.mouse.move(x + outwards * 400, y, { steps: 5 });
    await page.mouse.up();
    await expect(drawer.locator("output")).toHaveText("600");
    expect((await box(drawer)).width).toBe(600);

    await edge.focus();
    await page.keyboard.press("Home");
    await expect.poll(async () => (await box(drawer)).width).toBe(300);
    await page.keyboard.press(side === "right" ? "ArrowLeft" : "ArrowRight");
    await expect.poll(async () => (await box(drawer)).width).toBeGreaterThan(300);
  });
}

test("on a phone nothing can be resized, and a floating drawer keeps its gap", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 600 });
  const drawer = await show(page, "Sized right", "Sized");
  await expect(drawer.getByRole("separator")).toBeHidden();
  expect((await box(drawer)).width).toBe(327);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Floating" }).click();
  const floating = page.getByRole("dialog", { name: "Floating" });
  // Until its second frame it stands outside of the window, where it comes in from.
  await expect
    .poll(async () => {
      const { y, right, bottom } = await box(floating);
      return [y, 375 - right, 600 - bottom];
    })
    .toEqual([8, 8, 8]);
});

test("the inner edge says the width that a new size gives", async ({ page }) => {
  const drawer = await show(page, "Growing");
  const edge = drawer.getByRole("separator", { name: "Change width" });
  await expect(edge).toHaveAttribute("aria-valuenow", "320");
  await drawer.getByRole("button", { name: "Larger" }).click();
  await expect(edge).toHaveAttribute("aria-valuenow", "512");
});

test("in a bar with very large text nothing lies on anything else", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  const drawer = await show(page, "Growing");
  await page.addStyleTag({ content: "html{font-size:200%}" });
  const title = drawer.getByRole("heading", { name: "Growing" });
  await expect.poll(async () => (await box(title)).width).toBeGreaterThan(100);
  const parts = [title];
  for (const name of ["Back", "Share", "Close"]) parts.push(drawer.getByRole("button", { name }));
  const boxes = await Promise.all(parts.map(box));
  boxes.forEach((a, at) => {
    for (const b of boxes.slice(at + 1)) {
      const apart = a.right <= b.x || b.right <= a.x || a.bottom <= b.y || b.bottom <= a.y;
      expect(apart).toBe(true);
    }
  });
});

test("a high head and foot leave the body a place to read in", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 480 });
  const drawer = await show(page, "Tight");
  const body = drawer.locator("[data-slot=drawer-body]");
  await expect.poll(async () => (await box(body)).height).toBeCloseTo(128, 0);
  const done = drawer.getByRole("button", { name: "Done" });
  await done.scrollIntoViewIfNeeded();
  await expect.poll(async () => (await box(done)).bottom).toBeLessThanOrEqual(480);
});
