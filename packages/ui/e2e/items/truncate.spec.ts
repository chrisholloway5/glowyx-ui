import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import { fingersOn } from "./fingers.js";

const open = fixture("../items/truncate.fixture");
const everywhere = { tag: "@engines" };
const file = "minutes of the spring meeting, final-2.pdf";

/** The one that is open: another may still be fading away. */
const tooltip = (page: Page) => page.locator("[data-slot=tooltip-content][data-open]");
const text = (place: Locator) => place.locator("[data-slot=truncate]").first();

/** What the selection holds when all of an element is selected, which is what copying takes. */
const copied = (place: Locator) =>
  place.evaluate((element) => {
    const selection = getSelection();
    selection?.selectAllChildren(element);
    return selection?.toString().trim();
  });

test(
  "reads and copies as one text, with nothing between its halves",
  everywhere,
  async ({ page }) => {
    await open(page);
    expect(await copied(page.getByTestId("middle"))).toBe(file);
    expect(await copied(page.getByTestId("sentence"))).toBe(`Open ${file} or /usr/share/ now.`);
    await expect(page.getByRole("button", { name: file, exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: file, exact: true })).toBeVisible();
  },
);

test("stands on the base line of the text around it", everywhere, async ({ page }) => {
  await open(page);
  const tops = await page.getByTestId("sentence").evaluate((sentence) => {
    const range = document.createRange();
    const boxes = [...sentence.querySelectorAll("[data-slot=truncate-text], bdi")];
    range.selectNode(sentence.firstChild as Text);
    return [range, ...boxes].map((each) => each.getBoundingClientRect().top);
  });
  expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(1);
});

test("keeps the end in sight at any width, and gives it up last", everywhere, async ({ page }) => {
  await open(page);
  const place = page.getByTestId("middle");
  // The widths that the drawn halves take: a pseudo-element has no box to ask for, its style has a width.
  const drawn = () =>
    place.locator("[data-slot=truncate-halves]").evaluate((halves) => {
      const width = (part: string) => Number.parseFloat(getComputedStyle(halves, part).width);
      return { head: width("::before"), tail: width("::after"), room: halves.clientWidth };
    });
  const set = (width: number) =>
    place.evaluate((place, width) => {
      place.style.width = `${width}px`;
    }, width);
  await set(600);
  const { tail } = await drawn();
  for (const width of [300, 160, 100, 70]) {
    await set(width);
    const now = await drawn();
    expect(now.tail, `at ${width}px`).toBeCloseTo(tail, 0);
    expect(now.head + now.tail, `at ${width}px`).toBeLessThanOrEqual(width + 1);
  }
  await set(20);
  expect((await drawn()).tail).toBeLessThanOrEqual(21);
});

test("needs no script when a wider font comes late", async ({ page }) => {
  await open(page, { host: "main{font-family:monospace}" });
  const box = page.getByTestId("middle").locator("[data-slot=truncate-halves]");
  const right = await box.evaluate((halves) => {
    // No observer and no event: the browser alone.
    (document.querySelector("main") as HTMLElement).style.letterSpacing = "2px";
    const tail = Number.parseFloat(getComputedStyle(halves, "::after").width);
    const head = Number.parseFloat(getComputedStyle(halves, "::before").width);
    return { all: head + tail, room: halves.clientWidth };
  });
  expect(right.all).toBeLessThanOrEqual(right.room + 1);
});

test(
  "shows the end of a path whose start is cut, its full stop in place",
  everywhere,
  async ({ page }) => {
    await open(page);
    const { path, room, stop } = await page.getByTestId("start").evaluate((place) => {
      const letters = place.querySelector("bdi") as HTMLElement;
      const range = document.createRange();
      const node = letters.firstChild as Text;
      range.setStart(node, node.length - 1);
      range.setEnd(node, node.length);
      return {
        path: letters.getBoundingClientRect().right,
        room: place.getBoundingClientRect().right,
        stop: range.getBoundingClientRect().right,
      };
    });
    expect(Math.abs(path - room)).toBeLessThan(2);
    expect(Math.abs(stop - room)).toBeLessThan(2);
  },
);

test("Tab opens the tooltip, Escape closes it, and what fits is passed by", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Before" }).focus();
  await page.keyboard.press("Tab");
  await expect(text(page.getByTestId("middle"))).toBeFocused();
  await expect(tooltip(page)).toHaveText(file);
  await page.keyboard.press("Escape");
  await expect(tooltip(page)).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(text(page.getByTestId("start"))).toBeFocused();
  await page.keyboard.press("Tab");
  const button = page.getByRole("button", { name: file });
  await expect(button).toBeFocused();
  // By the button, clear of its focus ring.
  await expect(tooltip(page)).toHaveText(file);
  const [popup, at] = [await tooltip(page).boundingBox(), await button.boundingBox()];
  const gap = (at?.y ?? 0) - (popup?.y ?? 0) - (popup?.height ?? 0);
  expect(gap).toBeGreaterThan(4);
  expect(gap).toBeLessThan(16);
  await page.keyboard.press("Escape");
  await expect(tooltip(page)).toHaveCount(0);
  await expect(button).toBeFocused();
});

test("the pointer opens it only where something is cut", async ({ page }) => {
  await open(page);
  await text(page.getByTestId("fits")).hover();
  await page.waitForTimeout(800);
  await expect(tooltip(page)).toHaveCount(0);
  await text(page.getByTestId("middle")).hover();
  await expect(tooltip(page)).toHaveText(file);
});

test("keeps the line under a link's words", async ({ page }) => {
  await open(page);
  const lines = await page
    .getByTestId("link")
    .locator("[data-slot=truncate-box]")
    .evaluate((box) => getComputedStyle(box).textDecorationLine);
  expect(lines).toBe("underline");
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true });
  test("a finger that rests opens it until the next touch", async ({ page }) => {
    await open(page);
    const glass = await fingersOn(page);
    const box = await text(page.getByTestId("middle")).boundingBox();
    const point = { x: (box?.x ?? 0) + 20, y: (box?.y ?? 0) + 8 };
    const touch = (type: "touchStart" | "touchEnd", touchPoints: (typeof point)[]) =>
      glass(type, touchPoints);
    await touch("touchStart", [point]);
    await expect(tooltip(page)).toHaveText(file);
    await touch("touchEnd", []);
    await page.waitForTimeout(500);
    await expect(tooltip(page)).toHaveText(file);
    await page.touchscreen.tap(300, 500);
    await expect(tooltip(page)).toHaveCount(0);
  });
});
