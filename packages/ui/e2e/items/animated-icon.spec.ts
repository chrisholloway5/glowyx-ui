import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/animated-icon.fixture");

const moving = (root: Locator) =>
  root.evaluate((element) => element.getAnimations({ subtree: true }).length);
/** Movements of the icon's parts begun from now on, whether or not they are over by then. */
const countRuns = (root: Locator) =>
  root.evaluate((element) => {
    const seen = window as unknown as { runs: number };
    seen.runs = 0;
    for (const part of element.querySelectorAll<SVGElement>("[data-part='0']")) {
      const { animate } = Element.prototype;
      part.animate = (...args) => {
        seen.runs += 1;
        return animate.apply(part, args);
      };
    }
  });
/** Stops each movement of the icon's parts on its way, where the arrow is furthest from its place. */
const holdRuns = (icon: Locator) =>
  icon.evaluate((svg) => {
    for (const part of svg.querySelectorAll("[data-part]")) {
      const { animate } = Element.prototype;
      part.animate = (...args) => {
        const run = animate.apply(part, args);
        run.pause();
        run.currentTime = 240;
        return run;
      };
    }
  });

test("moves when the edge of its button is hovered, and ends at rest", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const button = page.getByTestId("button");
  const icon = button.locator("svg");
  const place = () =>
    icon.locator("[data-part='0']").evaluate((part) => part.getBoundingClientRect().x);
  const rest = await place();
  const box = await button.boundingBox();
  if (!box) throw new Error("no button");
  // Without a graphics card WebKit takes longer for a frame than the icon for its whole movement.
  await holdRuns(icon);
  await page.mouse.move(box.x + box.width - 12, box.y + box.height / 2);
  await expect.poll(place).toBeGreaterThan(rest);
  await page.mouse.move(0, 0);
  await expect.poll(() => button.evaluate((el) => el.matches(":hover"))).toBe(false);
  // It isn't cut off when the pointer leaves.
  expect(await place()).toBeGreaterThan(rest);
  await icon.evaluate((svg) => {
    for (const run of svg.getAnimations({ subtree: true })) run.play();
  });
  await expect.poll(() => moving(icon)).toBe(0);
  expect(await place()).toBe(rest);
});

test("a click doesn't play it twice, and the keyboard's focus plays it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const button = page.getByTestId("button");
  const runs = () => page.evaluate(() => (window as unknown as { runs: number }).runs);
  await countRuns(button);
  await button.hover();
  await expect.poll(() => moving(button)).toBe(0);
  await button.click();
  await expect(button).toBeFocused();
  expect(await runs()).toBe(1);
  await page.mouse.move(0, 0);
  await page.getByRole("button", { name: "Large" }).focus();
  await page.keyboard.press("Shift+Tab");
  await expect(button).toBeFocused();
  expect(await runs()).toBe(2);
});

test("plays in a menu when the arrow keys get to its item", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Menu" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "First" })).toBeFocused();
  const second = page.getByRole("menuitem", { name: "Second" });
  await countRuns(second);
  await page.keyboard.press("ArrowDown");
  await expect(second).toBeFocused();
  expect(await page.evaluate(() => (window as unknown as { runs: number }).runs)).toBe(1);
});

test("a Button sets its size, unless the icon has one", async ({ page }) => {
  await open(page);
  const width = (icon: Locator) => icon.evaluate((svg) => svg.getBoundingClientRect().width);
  expect(await width(page.getByTestId("button").locator("svg"))).toBe(16);
  expect(await width(page.getByTestId("large"))).toBe(24);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`turns round only with mirror and only from right to left, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    /** Where the tip of the arrow is, from the middle of the icon: a point on the drawing itself. */
    const tip = (id: string) =>
      page.getByTestId(id).evaluate((svg) => {
        const box = svg.getBoundingClientRect();
        const path = svg.querySelector("path") as SVGPathElement;
        const at = new DOMPoint(20, 12).matrixTransform(path.getScreenCTM() as DOMMatrix);
        return Math.sign(at.x - (box.x + box.width / 2));
      });
    expect(await tip("plain")).toBe(1);
    expect(await tip("mirrored")).toBe(dir === "ltr" ? 1 : -1);
  });
}

test("a part with a transform of its own rests in its place", async ({ page }) => {
  await open(page);
  const middle = await page.getByTestId("plain").evaluate((svg) => {
    const box = svg.getBoundingClientRect();
    const part = (svg.querySelector("rect") as SVGRectElement).getBoundingClientRect();
    return [part.x + part.width / 2 - box.x, part.y + part.height / 2 - box.y];
  });
  expect(middle.map(Math.round)).toEqual([48, 48]);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("stands still", async ({ page }) => {
    await open(page);
    await page.getByTestId("button").hover();
    expect(await moving(page.getByTestId("button"))).toBe(0);
  });
});
