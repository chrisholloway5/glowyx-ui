import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture(
  "../items/result-mark.fixture",
  ".busy{animation:busy 1s infinite}@keyframes busy{50%{opacity:.5}}",
);

const drawn = (page: Page, id: string) => page.getByTestId(id).locator("output");

/**
 * Presses a button and tells which parts move because of it, with the ms at which each ends. In one
 * go with the press: by the time a test hears of one, the drawing can be over.
 */
const movedBy = (page: Page, id: string, name: string) =>
  page.evaluate(
    async ([id, name]) => {
      const buttons = Array.from(document.querySelectorAll("button"));
      const within = (button: Element) => !id || button.closest(`[data-testid=${id}]`);
      buttons.find((button) => button.textContent === name && within(button))?.click();
      await new Promise(requestAnimationFrame);
      const ends: Record<string, number> = {};
      for (const animation of document.getAnimations()) {
        const effect = animation.effect as KeyframeEffect;
        const part = (effect.target as HTMLElement).dataset.slot ?? "";
        if (!part.startsWith("result-mark-")) continue;
        const end = Math.round(Number(effect.getComputedTiming().endTime));
        ends[part] = Math.max(ends[part] ?? 0, end);
      }
      return ends;
    },
    [id, name] as const,
  );

const still = (page: Page) =>
  page.waitForFunction(() =>
    document.getAnimations().every((each) => each instanceof CSSAnimation),
  );

test("draws the ring, then the mark, and says once that it stands", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await still(page);
  expect(await movedBy(page, "", "Show")).toEqual({
    "result-mark-halo": 650,
    "result-mark-ring": 350,
    "result-mark-stroke": 550,
  });
  await expect(drawn(page, "plain")).toHaveText("1");
  // An animation of the caller's own, which never ends, holds nothing up.
  await expect(drawn(page, "busy")).toHaveText("1");
});

test("a new result draws its mark at once and leaves the ring", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await movedBy(page, "", "Show");
  await expect(drawn(page, "plain")).toHaveText("1");
  await still(page);
  expect(await movedBy(page, "plain", "Try again")).toEqual({ "result-mark-stroke": 200 });
  await expect(drawn(page, "plain")).toHaveText("2");
});

test("a script that comes late finds it drawn and still says so", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await still(page);
  await expect(drawn(page, "late")).toHaveText("0");
  expect(await movedBy(page, "", "Take over")).toEqual({});
  await expect(drawn(page, "late")).toHaveText("1");
});

test("the halo never makes a box scroll", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await still(page);
  const over = await page
    .getByTestId("box")
    .evaluate((box) => [box.scrollWidth - box.clientWidth, box.scrollHeight - box.clientHeight]);
  expect(over).toEqual([0, 0]);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("stands at once and says so", { tag: "@engines" }, async ({ page }) => {
    await open(page);
    expect(await movedBy(page, "", "Show")).toEqual({});
    await expect(drawn(page, "plain")).toHaveText("1");
    const line = page.getByTestId("plain").locator("[data-slot=result-mark-stroke]").first();
    expect(await line.evaluate((each) => getComputedStyle(each).opacity)).toBe("1");
  });
});
