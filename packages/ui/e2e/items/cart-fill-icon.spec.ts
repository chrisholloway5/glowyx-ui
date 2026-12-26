import { expect, type Page, test } from "@playwright/test";
import { expectEveryChangeToEndWell, picture, running } from "../state-icons.js";
import { fixture } from "../support.js";

const open = fixture("../items/cart-fill-icon.fixture");

/**
 * Goes from one count to another, all within one task, and says what the script moves: its slot, and
 * how far it has moved from its place, in units of the grid, after a part of its time from 0 to 1.
 */
const movement = (page: Page, from: string, to: string, part: number) =>
  page.evaluate(
    async ({ from, to, part }) => {
      const press = async (name: string) => {
        const buttons = Array.from(document.querySelectorAll("button"));
        buttons.find(({ textContent }) => textContent === name)?.click();
        await Promise.resolve();
        // An effect runs before the next picture.
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
        return document.getAnimations();
      };
      for (const animation of await press(from)) animation.finish();
      return (await press(to)).map((animation) => {
        const element = (animation.effect as KeyframeEffect).target as SVGGraphicsElement;
        animation.pause();
        const place = (time: number) => {
          animation.currentTime = time * Number(animation.effect?.getComputedTiming().duration);
          const { x, y } = element.getBoundingClientRect();
          return { x: x / 4, y: y / 4 };
        };
        const start = place(1);
        const now = place(part);
        animation.finish();
        return {
          slot: element.dataset.slot?.replace("cart-fill-icon-", ""),
          x: Math.round((now.x - start.x) * 10) / 10,
          y: Math.round((now.y - start.y) * 10) / 10,
        };
      });
    },
    { from, to, part },
  );

test("every change ends as if the cart had always held that much", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  expect(await running(page)).toBe(0);
  await expectEveryChangeToEndWell(page, ["0", "1", "4", "6"]);
});

test("what adds no box falls in or is lifted out, and leaves the drawing as it was", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const one = await picture(page, "1");
  const full = await picture(page, "6");
  // From above, and at its place at the end.
  expect(await movement(page, "1", "2", 0)).toEqual([{ slot: "guest", x: 0, y: -6 }]);
  expect((await picture(page, "one")).differs(one)).toBeLessThan(0.002);
  expect(await movement(page, "2", "1", 0)).toEqual([{ slot: "guest", x: 0, y: 0 }]);
  expect((await picture(page, "one")).differs(one)).toBeLessThan(0.002);
  expect(await movement(page, "6", "7", 0.35)).toEqual([{ slot: "heap", x: 0, y: -1.5 }]);
  expect((await picture(page, "one")).differs(full)).toBeLessThan(0.002);
});

test("a refusal shakes the cart and changes nothing in it", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  expect(await movement(page, "4", "refused", 0)).toEqual([{ slot: "cart", x: 0, y: 0 }]);
  const four = await picture(page, "4");
  expect((await picture(page, "one")).differs(four)).toBeLessThan(0.002);
});

test("a count that is learnt late fills the cart without a movement", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const moving = (from: string) =>
    page.evaluate(async (from) => {
      const press = async (name: string) => {
        const buttons = Array.from(document.querySelectorAll("button"));
        buttons.find(({ textContent }) => textContent === name)?.click();
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
        return document.getAnimations();
      };
      for (const animation of await press(from)) animation.finish();
      const started = await press("6");
      for (const animation of started) animation.finish();
      return started.length;
    }, from);
  // Three boxes, each with its place and its opacity.
  expect(await moving("0")).toBe(6);
  expect(await moving("unknown")).toBe(0);
  expect((await picture(page, "one")).differs(await picture(page, "6"))).toBeLessThan(0.002);
});

test("a box that waits unseen above the cart catches no press", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const above = await page.getByTestId("0").evaluate((icon) => {
    const { x, y } = icon.getBoundingClientRect();
    return Array.from({ length: 24 }, (_, unit) =>
      icon.contains(document.elementFromPoint(x + unit * 4, y - 4)),
    );
  });
  expect(above).not.toContain(true);
});

test("the cart faces the other way from right to left", async ({ page }) => {
  await open(page);
  const cart = await picture(page, "4");
  await open(page, { dir: "rtl" });
  const turned = await picture(page, "4");
  expect(turned.differs(cart)).toBeGreaterThan(0.05);
  expect(turned.mirrored().differs(cart)).toBeLessThan(0.002);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("every change is there at once", async ({ page }) => {
    await open(page);
    for (const state of ["1", "2", "1", "4", "refused", "6", "7", "0"]) {
      await page.getByRole("button", { name: state, exact: true }).click();
      expect(await running(page), state).toBe(0);
      const own = await picture(page, state);
      expect((await picture(page, "one")).differs(own), state).toBeLessThan(0.002);
    }
  });
});
