import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import { type Finger, fingersOn } from "./fingers.js";
import type {} from "./use-drag-order.fixture.js";

const open = fixture("../items/use-drag-order.fixture");
const everywhere = { tag: "@engines" };

const handleOf = (page: Page, item: string) =>
  page.getByRole("button", { name: `Move ${item}`, exact: true });
const orderOf = (page: Page, group: string) =>
  page
    .getByTestId(group)
    .locator("li")
    .evaluateAll((items) => items.map((item) => item.dataset.testid).join(" "));
const middleOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It has no box");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
/** Takes hold of something, and goes a little way. */
const take = async (page: Page, what: Locator) => {
  const { x, y } = await middleOf(what);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 6, y + 6, { steps: 2 });
  return { x, y };
};
const moves = (page: Page) => page.evaluate(() => window.moves);

test("drags an item in its list, and opens no menu after it", everywhere, async ({ page }) => {
  await open(page);
  const { x, y } = await take(page, handleOf(page, "a0"));
  await page.mouse.move(x, y + 100, { steps: 4 });
  await expect(page.getByTestId("a0")).toHaveAttribute("data-dragging", "");
  await expect(page.getByTestId("one")).toHaveAttribute("data-over", "");
  // The others stand aside by its height and the space.
  await expect
    .poll(() => page.getByTestId("a1").evaluate((item) => getComputedStyle(item).transform))
    .toBe("matrix(1, 0, 0, 1, 0, -50)");
  await page.mouse.up();
  expect(await orderOf(page, "one")).toBe("a1 a2 a0 a3");
  expect(await moves(page)).toEqual(["a0 one:0>one:2"]);
  await page.waitForTimeout(100);
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(page.getByTestId("a1")).not.toHaveAttribute("style", /transform|transition/);
  await expect(page.getByText("a0, moved to position 3 of 4 in One")).toBeAttached();
});

test(
  "drags an item to another list, but not to one that refuses it",
  everywhere,
  async ({ page }) => {
    await open(page);
    // Before anything stands aside.
    const refused = await middleOf(page.getByTestId("c0"));
    const target = await middleOf(handleOf(page, "b1"));
    await take(page, handleOf(page, "a1"));
    await page.mouse.move(refused.x, refused.y, { steps: 4 });
    await expect(page.getByTestId("closed")).not.toHaveAttribute("data-over", /.*/);
    await page.mouse.move(target.x, target.y - 10, { steps: 4 });
    await expect(page.getByTestId("two")).toHaveAttribute("data-over", "");
    await page.mouse.up();
    expect(await orderOf(page, "one")).toBe("a0 a2 a3");
    expect(await orderOf(page, "two")).toBe("b0 a1 b1");
  },
);

test(
  "opens its menu with a click, and keeps the focus through a move",
  everywhere,
  async ({ page }) => {
    await open(page);
    await handleOf(page, "a0").click();
    const entries = page.getByRole("menuitem");
    await expect(entries).toHaveText(["Move down", "Move to the end", "Move to Two"]);
    await entries.getByText("Move to Two").click();
    expect(await orderOf(page, "two")).toBe("b0 b1 a0");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(handleOf(page, "a0")).toBeFocused();
  },
);

test(
  "moves with Alt and an arrow key, and never goes back in the history",
  everywhere,
  async ({ page }) => {
    await open(page);
    await page.evaluate(() => {
      window.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") window.moves.push(`prevented ${event.defaultPrevented}`);
      });
    });
    await handleOf(page, "a0").focus();
    await page.keyboard.press("Alt+ArrowDown");
    await expect(handleOf(page, "a0")).toBeFocused();
    await page.keyboard.press("Alt+ArrowLeft");
    await page.keyboard.press("Alt+ArrowRight");
    await expect(handleOf(page, "a0")).toBeFocused();
    expect(await moves(page)).toEqual(["a0 one:0>one:1", "prevented true", "a0 one:1>two:1"]);
    await expect(page.getByRole("menu")).toHaveCount(0);
  },
);

test("puts the item back on Escape", async ({ page }) => {
  await open(page);
  const { x, y } = await take(page, handleOf(page, "a0"));
  await page.mouse.move(x, y + 100, { steps: 3 });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  expect(await orderOf(page, "one")).toBe("a0 a1 a2 a3");
  expect(await moves(page)).toEqual([]);
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(page.locator("[data-dragging]")).toHaveCount(0);
});

test("isn't cut off by a column that scrolls", everywhere, async ({ page }) => {
  await open(page);
  const item = page.getByTestId("l1");
  await item.getByRole("textbox").fill("kept");
  const [before, next] = await Promise.all([
    item.boundingBox(),
    page.getByTestId("l2").boundingBox(),
  ]);
  const style = await item.evaluate((item) => {
    const { color, backgroundColor, padding, borderTopWidth } = getComputedStyle(item);
    return { color, backgroundColor, padding, borderTopWidth };
  });
  const { x, y } = await take(page, handleOf(page, "l1"));
  const during = await item.boundingBox();
  expect(during?.width).toBeCloseTo(before?.width ?? 0, 0);
  expect(during?.x).toBeCloseTo((before?.x ?? 0) + 6, 0);
  expect(during?.y).toBeCloseTo((before?.y ?? 0) + 6, 0);
  // The place it left stays free.
  expect((await page.getByTestId("l2").boundingBox())?.y).toBeCloseTo(next?.y ?? 0, 0);
  expect(
    await item.evaluate((item) => {
      const { color, backgroundColor, padding, borderTopWidth } = getComputedStyle(item);
      return { color, backgroundColor, padding, borderTopWidth };
    }),
  ).toEqual(style);

  await page.mouse.move(x + 180, y - 10, { steps: 5 });
  const seen = await page.evaluate(
    ([x = 0, y = 0]) => document.elementFromPoint(x, y)?.closest("li")?.dataset.testid,
    [x + 190, y - 10],
  );
  expect(seen).toBe("l1");
  await page.mouse.up();
  expect(await orderOf(page, "right")).toBe("r0 l1 r1 r2");
  await expect(page.getByTestId("l1")).not.toHaveAttribute("popover", /.*/);
});

test("scrolls the list near its edge", async ({ page }) => {
  await open(page);
  const list = page.getByTestId("left");
  const { x } = await take(page, handleOf(page, "l0"));
  const box = await list.boundingBox();
  await page.mouse.move(x, (box?.y ?? 0) + 190, { steps: 4 });
  await expect
    .poll(() => list.evaluate((list) => list.scrollHeight - list.clientHeight - list.scrollTop))
    .toBeLessThan(2);
  await page.mouse.up();
  expect((await moves(page))[0]).toMatch(/^l0 left:0>left:1[01]$/);
  await expect(page.getByTestId("l0")).toBeInViewport();
});

test("keeps an item that a key moves in view", everywhere, async ({ page }) => {
  await open(page);
  const list = page.getByTestId("left");
  await handleOf(page, "l0").focus();
  const isInside = () =>
    page.getByTestId("l0").evaluate((item) => {
      const [inner, outer] = [item, item.parentElement as Element].map((one) =>
        one.getBoundingClientRect(),
      ) as [DOMRect, DOMRect];
      const isStill = item.getAnimations().length === 0;
      return isStill && inner.top >= outer.top - 1 && inner.bottom <= outer.bottom + 1;
    });
  for (let press = 1; press <= 6; press += 1) {
    await page.keyboard.press("Alt+ArrowDown");
    // Once it has arrived, and not where it came from.
    await expect.poll(isInside).toBe(true);
  }
  expect(await list.evaluate(({ scrollTop }) => scrollTop)).toBeGreaterThan(100);
});

test("goes with the page when that is scrolled during a drag", async ({ page }) => {
  await open(page);
  const { x, y } = await take(page, handleOf(page, "a0"));
  await page.mouse.move(x, y + 20);
  await page.mouse.wheel(0, 50);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(50);
  const box = await handleOf(page, "a0").boundingBox();
  expect((box?.y ?? 0) + (box?.height ?? 0) / 2).toBeCloseTo(y + 20, 0);
  await page.mouse.up();
});

test("puts tiles in order, held anywhere but in a field", everywhere, async ({ page }) => {
  await open(page);
  await page.getByTestId("tiles").scrollIntoViewIfNeeded();
  const field = await middleOf(page.getByTestId("t0").getByRole("textbox"));
  await page.mouse.move(field.x, field.y);
  await page.mouse.down();
  await page.mouse.move(field.x + 120, field.y, { steps: 3 });
  await expect(page.locator("[data-dragging]")).toHaveCount(0);
  await page.mouse.up();

  const { x, y } = await middleOf(page.getByTestId("t0"));
  await page.mouse.move(x, y + 30);
  await page.mouse.down();
  await page.mouse.move(x + 120, y + 130, { steps: 5 });
  await page.mouse.up();
  expect(await orderOf(page, "tiles")).toBe("t1 t2 t3 t4 t0 t5");
  // At once, while the tiles still glide.
  await handleOf(page, "t0").focus();
  await page.keyboard.press("Alt+ArrowUp");
  expect(await orderOf(page, "tiles")).toBe("t1 t0 t2 t3 t4 t5");
});

test("takes hold of an item that is still on its way", async ({ page }) => {
  await open(page);
  await handleOf(page, "a0").focus();
  for (let press = 0; press < 3; press += 1) await page.keyboard.press("Alt+ArrowDown");
  expect(await orderOf(page, "one")).toBe("a1 a2 a3 a0");
  await page.waitForTimeout(250);
  const { x, y } = await middleOf(handleOf(page, "a0"));
  await page.keyboard.press("Alt+ArrowUp");
  // It is third now, and still near the end on the screen.
  await page.mouse.move(x, y - 10);
  await page.mouse.down();
  await page.mouse.move(x, y - 20);
  await page.mouse.up();
  expect((await moves(page)).slice(4)).toEqual([]);
  expect(await orderOf(page, "one")).toBe("a1 a2 a0 a3");
});

test("mirrors left and right from right to left", async ({ page }) => {
  await open(page, { dir: "rtl" });
  await handleOf(page, "a0").focus();
  await page.keyboard.press("Alt+ArrowLeft");
  expect(await orderOf(page, "two")).toBe("a0 b0 b1");
  await page.getByTestId("tiles").scrollIntoViewIfNeeded();
  await take(page, handleOf(page, "t0"));
  const { x, y } = await middleOf(handleOf(page, "t1"));
  await page.mouse.move(x, y, { steps: 5 });
  await page.mouse.up();
  expect(await orderOf(page, "tiles")).toBe("t1 t0 t2 t3 t4 t5");
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  const touch = async (page: Page) => {
    const glass = await fingersOn(page);
    return (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0, next?: Finger) =>
      glass(type, type === "touchEnd" ? [] : [{ x, y }], next && [next]);
  };

  test("scrolls over tiles, and drags one after a rest", async ({ page }) => {
    await open(page);
    const finger = await touch(page);
    await page.getByTestId("tiles").scrollIntoViewIfNeeded();
    let { x, y } = await middleOf(page.getByTestId("t4"));
    const before = await page.evaluate(() => window.scrollY);
    // Over 10 px at once: a finger may wander that far and still rest.
    await finger("touchStart", x + 30, y + 20, { x: x + 30, y: y });
    for (let by = 30; by <= 100; by += 10) await finger("touchMove", x + 30, y + 20 - by);
    await finger("touchEnd");
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before + 40);
    expect(await moves(page)).toEqual([]);

    await page.waitForTimeout(300);
    ({ x, y } = await middleOf(page.getByTestId("t0")));
    await finger("touchStart", x, y + 30);
    await expect(page.getByTestId("t0")).toHaveAttribute("data-dragging", "");
    const held = await page.evaluate(() => window.scrollY);
    for (let by = 20; by <= 120; by += 20) await finger("touchMove", x + by, y + 30);
    await finger("touchEnd");
    expect(await orderOf(page, "tiles")).toBe("t1 t0 t2 t3 t4 t5");
    expect(await page.evaluate(() => window.scrollY)).toBe(held);
  });
});
