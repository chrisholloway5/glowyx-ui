import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/alert-actions.fixture");

const middle = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not on the page");
  return box.y + box.height / 2;
};

test("closed from the keyboard, it hands the focus on, and what is below doesn't jump", async ({
  page,
}) => {
  await open(page);
  const after = page.getByTestId("after");
  const below = async () => (await after.boundingBox())?.y ?? 0;
  const start = await below();
  // Holds the folding at its start.
  await page.evaluate(() => {
    const { animate } = Element.prototype;
    Element.prototype.animate = function (...args) {
      const folding = animate.apply(this, args);
      folding.pause();
      return Object.assign(window, { folding }).folding;
    };
  });
  const seek = (time: number) =>
    page.evaluate((time) => {
      (window as unknown as { folding: Animation }).folding.currentTime = time;
    }, time);
  await page.getByRole("button", { name: "Dismiss second" }).focus();
  await page.keyboard.press("Enter");
  await expect(after).toBeFocused();
  expect(await below()).toBeCloseTo(start);
  await seek(50);
  expect(await below()).toBeLessThan(start);
  await seek(149.99);
  const last = await below();
  await page.evaluate(() => (window as unknown as { folding: Animation }).folding.finish());
  await expect(page.getByTestId("second")).toHaveCount(0);
  // The gap of the column has gone with it: all that is left at the end is its two lines, which a
  // browser draws no thinner than a pixel.
  expect(last - (await below())).toBeLessThanOrEqual(2);
  expect(start - last).toBeGreaterThan(80);
});

test("closed with a mouse, it moves no focus and hears a double click once", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Dismiss second" }).dblclick();
  await expect(page.getByTestId("second")).toHaveCount(0);
  await expect(page.getByTestId("after")).not.toBeFocused();
  await expect(page.getByRole("status").last()).toBeVisible();
  await expect(page.locator("output")).toHaveText("1 closed");
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("it goes at once", async ({ page }) => {
    await open(page);
    const animated = await page.getByTestId("first").evaluate((alert) => {
      let count = 0;
      const { animate } = Element.prototype;
      Element.prototype.animate = function (...args) {
        count += 1;
        return animate.apply(this, args);
      };
      alert.querySelector<HTMLElement>("[data-slot=alert-close]")?.click();
      return new Promise<number>((done) => setTimeout(() => done(count), 50));
    });
    expect(animated).toBe(0);
    await expect(page.getByTestId("first")).toHaveCount(0);
  });
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`buttons at the end share the line while there is room, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    for (const size of ["sm", "md"]) {
      const alert = page.getByTestId(`end-${size}`);
      const title = alert.locator("[data-slot=alert-title]");
      const button = alert.getByRole("button", { name: "Restart" });
      const close = alert.getByRole("button", { name: `Dismiss ${size}` });
      expect(await middle(button), size).toBeCloseTo(await middle(title), 0);
      expect(await middle(close), size).toBeCloseTo(await middle(title), 0);
      const [b, c] = [await button.boundingBox(), await close.boundingBox()];
      if (!b || !c) throw new Error("no buttons");
      const gap = dir === "ltr" ? c.x - (b.x + b.width) : b.x - (c.x + c.width);
      expect(gap, size).toBeGreaterThan(3);
      expect(Math.min(c.width, c.height), size).toBeGreaterThanOrEqual(24);
    }

    await page.getByRole("button", { name: "Narrow" }).click();
    for (const size of ["sm", "md"]) {
      const alert = page.getByTestId(`end-${size}`);
      const title = await alert.locator("[data-slot=alert-title]").boundingBox();
      const button = await alert.getByRole("button", { name: "Restart" }).boundingBox();
      const box = await alert.boundingBox();
      if (!title || !button || !box) throw new Error("no alert");
      expect(button.y, size).toBeGreaterThanOrEqual(title.y + title.height);
      expect(box.y + box.height - (button.y + button.height), size).toBeGreaterThan(4);
    }
  });
}

test("a word longer than the line breaks, above the buttons' line too", async ({ page }) => {
  await open(page);
  const alert = page.getByTestId("long-word");
  const close = await alert.getByRole("button", { name: "Dismiss the long word" }).boundingBox();
  for (const part of ["alert-title", "alert-description"]) {
    const text = await alert.locator(`[data-slot=${part}]`).boundingBox();
    expect((text?.x ?? 0) + (text?.width ?? 0), part).toBeLessThanOrEqual(close?.x ?? 0);
  }
});

test("the text keeps clear of a close button that has a tooltip", async ({ page }) => {
  await open(page);
  const alert = page.getByTestId("hinted");
  const title = await alert.locator("[data-slot=alert-title]").boundingBox();
  const close = await alert.getByRole("button", { name: "Dismiss the report" }).boundingBox();
  expect((title?.x ?? 0) + (title?.width ?? 0)).toBeLessThanOrEqual(close?.x ?? 0);
});

test("buttons at the end stand there beside bare text too", async ({ page }) => {
  await open(page);
  const alert = page.getByTestId("untitled");
  const box = await alert.boundingBox();
  const button = await alert.getByRole("button", { name: "Undo" }).boundingBox();
  if (!box || !button) throw new Error("no alert");
  // The padding and the line of the box.
  expect(box.x + box.width - (button.x + button.width)).toBeCloseTo(17, 0);
});
