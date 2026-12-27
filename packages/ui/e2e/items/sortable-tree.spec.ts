import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";
import type {} from "./sortable-tree.fixture.js";

const { open: openScene } = itemPage("sortable-tree");
const open = (page: Page) => openScene(page, "Trees");
const everywhere = { tag: "@engines" };

const handleOf = (within: Locator, item: string) =>
  within.getByRole("button", { name: `Move ${item}`, exact: true });
const rowOf = (within: Locator, item: string) => within.locator(`[data-motion-key="${item}"]`);
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It has no box");
  return box;
};
const treesOf = (page: Page) => page.evaluate(() => window.trees ?? []);
/** Once no row glides any more. */
const settled = (page: Page) =>
  page.evaluate(async () => {
    await Promise.allSettled(document.getAnimations().map((animation) => animation.finished));
  });
const take = async (page: Page, what: Locator) => {
  const { x, y, width, height } = await boxOf(what);
  const [left, top] = [x + width / 2, y + height / 2];
  await page.mouse.move(left, top);
  await page.mouse.down();
  await page.mouse.move(left, top + 6, { steps: 2 });
  return { x: left, y: top };
};

test("lands where the line was, on its level, once", everywhere, async ({ page }) => {
  await open(page);
  const plain = page.getByTestId("plain");
  const line = plain.locator("[data-slot=sortable-tree-line]");
  const { x } = await take(page, handleOf(plain, "d"));
  const target = await boxOf(rowOf(plain, "a2"));
  // Between a2 and b, where three levels are possible.
  await page.mouse.move(x, target.y + target.height - 4, { steps: 5 });
  await expect(line).toHaveAttribute("data-level", "1");
  await page.mouse.move(x + 26, target.y + target.height - 4, { steps: 5 });
  await expect(line).toHaveAttribute("data-level", "2");
  const shown = await boxOf(line);
  expect(shown.y).toBeCloseTo(target.y + target.height, -1);
  // The row goes along with the pointer.
  expect((await boxOf(handleOf(plain, "d"))).x).toBeGreaterThan(x);
  await page.mouse.up();
  expect(await treesOf(page)).toEqual(["a(a1 a2 d) b c(c1)"]);
  await expect(line).toHaveCount(0);
  await expect
    .poll(async () => (await boxOf(rowOf(plain, "d"))).y)
    .toBeCloseTo(target.y + target.height, 0);
  // The click that ends a drag opens no menu.
  await expect(page.getByRole("menu")).toHaveCount(0);
});

test("takes a branch along folded, and shows it whole again", everywhere, async ({ page }) => {
  await open(page);
  const plain = page.getByTestId("plain");
  await rowOf(plain, "a1").getByRole("textbox").fill("kept");
  const { x } = await take(page, handleOf(plain, "a"));
  await expect(rowOf(plain, "a1")).toBeHidden();
  await settled(page);
  const target = await boxOf(rowOf(plain, "b"));
  await page.mouse.move(x, target.y + target.height - 4, { steps: 5 });
  await page.mouse.up();
  expect(await treesOf(page)).toEqual(["b a(a1 a2) c(c1) d"]);
  await expect(rowOf(plain, "a1").getByRole("textbox")).toHaveValue("kept");
});

test("is mirrored from right to left", everywhere, async ({ page }) => {
  await open(page);
  const cards = page.getByTestId("cards");
  await cards.scrollIntoViewIfNeeded();
  await handleOf(cards, "b").focus();
  await page.keyboard.press("Alt+ArrowLeft");
  expect(await treesOf(page)).toEqual(["a(a1 a2 b) c(c1) d"]);
  await expect(handleOf(cards, "b")).toBeFocused();
  await page.keyboard.press("Alt+ArrowRight");
  expect((await treesOf(page)).at(-1)).toBe("a(a1 a2) b c(c1) d");
  await expect(handleOf(cards, "b")).toBeFocused();
  await settled(page);

  const { x, y } = await take(page, handleOf(cards, "b"));
  await page.mouse.move(x - 26, y, { steps: 5 });
  await page.mouse.up();
  expect((await treesOf(page)).at(-1)).toBe("a(a1 a2 b) c(c1) d");
});

test("moves by the menu, with the focus", everywhere, async ({ page }) => {
  await open(page);
  const plain = page.getByTestId("plain");
  await handleOf(plain, "a2").click();
  await page.getByRole("menuitem", { name: "Move out of a" }).click();
  expect(await treesOf(page)).toEqual(["a(a1) a2 b c(c1) d"]);
  await expect(handleOf(plain, "a2")).toBeFocused();
});

test("opens a closed branch under a pointer that rests", everywhere, async ({ page }) => {
  await open(page);
  const cards = page.getByTestId("cards");
  await cards.scrollIntoViewIfNeeded();
  await cards.getByRole("button", { name: "Inside a", exact: true }).click();
  await expect(rowOf(cards, "a1")).toHaveCount(0);
  await settled(page);
  const { x } = await take(page, handleOf(cards, "b"));
  const { y, height } = await boxOf(rowOf(cards, "a"));
  await page.mouse.move(x, y + height / 2 + 4, { steps: 5 });
  await expect(rowOf(cards, "a1")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.mouse.up();
  expect(await treesOf(page)).toEqual([]);
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("scrolls rows that can be dragged, and drags after a rest", async ({ page }) => {
    await open(page);
    const long = page.getByTestId("long");
    const scroller = long.locator("[data-slot=sortable-tree]");
    await long.scrollIntoViewIfNeeded();
    const { x } = await boxOf(long);
    const client = await page.context().newCDPSession(page);
    const finger = (type: "touchStart" | "touchMove" | "touchEnd", y = 0) =>
      client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x: x + 200, y }],
      });
    const middleOf = async (item: string) => {
      const { y, height } = await boxOf(rowOf(long, item));
      return y + height / 2;
    };
    const from = await middleOf("m2");
    await finger("touchStart", from);
    for (let by = 10; by <= 80; by += 10) await finger("touchMove", from - by);
    await finger("touchEnd");
    await expect.poll(() => scroller.evaluate((box) => box.scrollTop)).toBeGreaterThan(30);
    expect(await treesOf(page)).toEqual([]);

    // The list goes on by itself for a while after the finger has left it.
    const top = () => scroller.evaluate((box) => box.scrollTop);
    await expect
      .poll(async () => {
        const before = await top();
        await page.waitForTimeout(150);
        return (await top()) - before;
      })
      .toBe(0);
    // Two rows in the middle of the box: within 48 px of its edges it would scroll on under the finger.
    const { y: edge } = await boxOf(scroller);
    let upper = 2;
    while ((await middleOf(`m${upper}`)) - 10 < edge + 50) upper++;
    const lower = `m${upper + 1}`;
    const [start, end] = [await middleOf(lower), await middleOf(`m${upper}`)];
    await finger("touchStart", start);
    await expect(long.locator("[data-dragging]")).toHaveText(lower);
    for (const part of [0.25, 0.5, 0.75, 1]) {
      await finger("touchMove", start + (end - 10 - start) * part);
    }
    await finger("touchEnd");
    await expect
      .poll(async () => (await treesOf(page)).at(-1))
      .toContain(` m${upper - 1} ${lower} m${upper} m${upper + 2} `);
  });
});
