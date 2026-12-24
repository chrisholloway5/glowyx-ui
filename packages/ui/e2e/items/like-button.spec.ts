import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("like-button");

/** Stops everything that moves at a time of its own clock. */
const holdAt = (page: Page, ms: number) =>
  page.evaluate((ms) => {
    for (const animation of document.getAnimations()) {
      animation.pause();
      animation.currentTime = ms;
    }
  }, ms);

/** Opens a scene whose timers wait, so that nothing is taken away while it is looked at. */
async function openStill(page: Page, scene: string) {
  await page.clock.install();
  await open(page, scene);
  await page.clock.pauseAt(Date.now() + 60_000);
}

test("the burst stays inside the button, and the box around it doesn't scroll", {
  tag: "@engines",
}, async ({ page }) => {
  await openStill(page, "InABox");
  const button = page.getByRole("button");
  const before = await button.boundingBox();
  expect(before).toMatchObject({ width: 40, height: 40 });
  await button.click();
  await expect(page.locator("[data-slot=like-button-speck]")).toHaveCount(6);
  for (const ms of [100, 250, 480]) {
    await holdAt(page, ms);
    const found = await page.getByTestId("box").evaluate((box) => {
      const outer = box.getBoundingClientRect();
      const parts = box.querySelectorAll(
        "[data-slot=like-button-speck],[data-slot=like-button-ring]",
      );
      return {
        scrolls: box.scrollWidth > box.clientWidth || box.scrollHeight > box.clientHeight,
        outside: [...parts].filter((part) => {
          const { top, bottom, left, right } = part.getBoundingClientRect();
          return (
            top < outer.top || bottom > outer.bottom || left < outer.left || right > outer.right
          );
        }).length,
      };
    });
    expect(found).toEqual({ scrolls: false, outside: 0 });
  }
  await page.clock.runFor(600);
  await expect(page.locator("[data-slot=like-button-burst]")).toHaveCount(0);
  expect(await button.boundingBox()).toEqual(before);
});

test("digits roll by the height of the number, and nothing beside them moves", {
  tag: "@engines",
}, async ({ page }) => {
  await openStill(page, "Counting");
  const after = await page.getByTestId("after").boundingBox();
  const count = page.locator("[data-slot=like-button-count]");
  const place = await count.boundingBox();
  await page.getByRole("button").click();
  const top = (name: string) =>
    page
      .locator(`[data-slot=like-button-${name}]`)
      .evaluate(
        (layer) =>
          layer.getBoundingClientRect().top -
          (layer.parentElement as HTMLElement).getBoundingClientRect().top,
      );
  const height = place?.height ?? 0;
  await holdAt(page, 0);
  expect(await top("in")).toBeCloseTo(height, 0);
  expect(await top("out")).toBeCloseTo(0, 0);
  await holdAt(page, 239.9);
  expect(await top("in")).toBeCloseTo(0, 0);
  expect(await top("out")).toBeCloseTo(-height, 0);
  expect(await count.boundingBox()).toEqual(place);
  expect(await page.getByTestId("after").boundingBox()).toEqual(after);
  await page.clock.runFor(300);
  await expect(count).toHaveText("1,240");
  expect(await count.boundingBox()).toEqual(place);
});

test("in Arabic the digits that roll stand where they stand at rest", {
  tag: "@engines",
}, async ({ page }) => {
  await openStill(page, "RightToLeft");
  const button = page.getByRole("button").last();
  await button.click();
  /** The left edge of each of the last two digits, in a layer or in the number at rest. */
  const edges = (name: string) =>
    button.locator(`[data-slot=like-button-${name}]`).evaluate((layer) => {
      const found: number[] = [];
      const walker = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (let i = 0; i < (node.textContent ?? "").length; i++) {
          const range = document.createRange();
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          found.push(Math.round(range.getBoundingClientRect().left));
        }
      }
      return found;
    });
  await holdAt(page, 239.9);
  const rolling = await edges("in");
  await page.clock.runFor(300);
  expect(rolling).toHaveLength(5);
  expect(await edges("count")).toEqual(rolling);
});

test("the icon stays where it is when the first like brings a number", async ({ page }) => {
  await open(page, "RightToLeft");
  const button = page.getByRole("button").first();
  const inset = () =>
    button.evaluate((element) => {
      const icon = element.querySelector("svg") as SVGElement;
      return element.getBoundingClientRect().right - icon.getBoundingClientRect().right;
    });
  const before = await inset();
  await button.click();
  await expect(button.locator("[data-slot=like-button-count]")).toHaveCount(1);
  await page.waitForTimeout(400);
  expect(await inset()).toBeCloseTo(before, 0);
  expect((await button.boundingBox())?.height).toBe(40);
});
