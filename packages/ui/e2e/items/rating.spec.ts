import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/rating.fixture");

const rating = (page: Page, name: string) => page.getByRole("radiogroup", { name });
/** How much of the stars is full, in stars. */
const full = (stars: Locator) =>
  stars.locator("[data-slot=rating-full]").evaluateAll((layers) =>
    layers.reduce((sum, layer) => {
      const star = layer.parentElement as HTMLElement;
      return sum + layer.getBoundingClientRect().width / star.getBoundingClientRect().width;
    }, 0),
  );
const middle = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not drawn");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

for (const dir of ["ltr", "rtl"] as const) {
  test(`the half that is pressed counts, ${dir}`, { tag: "@engines" }, async ({ page }) => {
    await open(page, { dir });
    const half = rating(page, "Half");
    const { x, y } = await middle(half.locator("[data-slot=rating-item]").nth(2));
    const before = dir === "ltr" ? -6 : 6;
    await page.mouse.click(x + before, y);
    await expect(half.getByRole("radio", { name: "2.5 stars" })).toBeChecked();
    await page.mouse.click(x - before, y);
    await expect(half.getByRole("radio", { name: "3 stars" })).toBeChecked();
  });

  test(`an average cuts its last star where it is, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    const display = page.getByRole("img", { name: "4.3 of 5 stars" });
    expect(await full(display)).toBeCloseTo(4.3, 1);
    const last = display.locator("[data-slot=rating-icon]").last();
    const [star, cut] = await last.evaluate((node) =>
      [node, node.querySelector("[data-slot=rating-full]") as Element].map((element) => {
        const { left, right } = element.getBoundingClientRect();
        return { left, right };
      }),
    );
    const side = dir === "ltr" ? "left" : "right";
    expect(cut?.[side]).toBeCloseTo(star?.[side] ?? 0, 1);
  });
}

test("a mouse sees the rating before it presses, until it leaves", async ({ page }) => {
  await open(page);
  const whole = rating(page, "Whole");
  await whole.getByRole("radio", { name: "2 stars" }).click();
  await whole.getByRole("radio", { name: "4 stars" }).hover();
  await expect.poll(() => full(whole)).toBe(4);
  await page.mouse.move(0, 0);
  await expect.poll(() => full(whole)).toBe(2);
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("a tap chooses, and the same star again takes it back", async ({ page }) => {
    await open(page);
    const whole = rating(page, "Whole");
    const star = whole.getByRole("radio", { name: "3 stars" });
    await star.tap();
    await expect(star).toBeChecked();
    expect(await full(whole)).toBe(3);
    await star.tap();
    await expect(whole.getByRole("radio", { name: "No rating" })).toBeChecked();
    await expect.poll(() => full(whole)).toBe(0);
  });

  test("a slide along the stars chooses where it ends", async ({ page }) => {
    await open(page);
    const whole = rating(page, "Whole");
    const from = await middle(whole.getByRole("radio", { name: "1 star" }));
    const to = await middle(whole.getByRole("radio", { name: "4 stars" }));
    // Playwright has a tap only; this is what the browser itself gets from the glass.
    const glass = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) =>
      glass.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: x === undefined ? [] : [{ x, y: from.y }],
      });
    await touch("touchStart", from.x);
    for (let step = 1; step <= 6; step++)
      await touch("touchMove", from.x + ((to.x - from.x) * step) / 6);
    await expect.poll(() => full(whole)).toBe(4);
    await expect(whole.getByRole("radio", { name: "4 stars" })).not.toBeChecked();
    await touch("touchEnd");
    await expect(whole.getByRole("radio", { name: "4 stars" })).toBeChecked();
    expect(await full(whole)).toBe(4);
  });
});
