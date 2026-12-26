import { expect, type Page, test } from "@playwright/test";
import { expectEveryChangeToEndWell, go, picture, running } from "../state-icons.js";
import { fixture } from "../support.js";

const open = fixture("../items/cloud-state-icon.fixture");
const states = ["saved", "saving", "offline", "conflict", "error"];

/** Longer than an icon goes on showing that it saves. */
const hold = (page: Page) => page.clock.runFor(700);

test("every change ends as if the cloud had always been in that state", {
  tag: "@engines",
}, async ({ page }) => {
  await page.clock.install();
  // Two arcs that turn are never at the same place.
  await open(page, { host: "[data-slot=cloud-state-icon-turn]{animation:none!important}" });
  expect(await running(page)).toBe(0);
  await expectEveryChangeToEndWell(page, states, () => hold(page));
});

test("the arc turns only while something is saved", { tag: "@engines" }, async ({ page }) => {
  await page.clock.install();
  await open(page);
  // The one that has been saving from the start.
  expect(await running(page)).toBe(1);
  await go(page, "saving");
  expect(await running(page)).toBe(3);
  // Read within the task that saves, so that no time passes.
  const next = await page.getByTestId("one").evaluate(async (icon) => {
    document.querySelector("button")?.click();
    await Promise.resolve();
    return icon.getAttribute("data-state");
  });
  expect(next).toBe("saving");
  await hold(page);
  await expect(page.getByTestId("one")).toHaveAttribute("data-state", "saved");
  await go(page);
  expect(await running(page)).toBe(1);
});

test("the outline opens at the top and at the foot in a conflict", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const places = [
    [12, 5],
    [12, 19.25],
    [2, 14.5],
    [22, 14.5],
  ] as const;
  const seen = async (state: string) => {
    const { inked } = await picture(page, state);
    return places.map(([x, y]) => inked(x, y));
  };
  expect(await seen("saved")).toEqual([true, true, true, true]);
  expect(await seen("conflict")).toEqual([false, false, true, true]);
});

test("a quiet cloud goes two seconds after the tick, and comes back at once", {
  tag: "@engines",
}, async ({ page }) => {
  await page.clock.install();
  await open(page);
  const quiet = page.getByTestId("quiet");
  await expect(quiet).toHaveCSS("opacity", "0");
  await go(page, "saving");
  await expect(quiet).toHaveCSS("opacity", "1");
  await page.getByRole("button", { name: "saved", exact: true }).click();
  await hold(page);
  await expect(quiet).toHaveAttribute("data-state", "saved");
  const opacities = await quiet.evaluate((svg) => {
    const [fade] = svg.getAnimations();
    return [1990, 2290, 2300].map((time) => {
      if (fade) fade.currentTime = time;
      return Math.round(Number(getComputedStyle(svg).opacity));
    });
  });
  expect(opacities).toEqual([1, 0, 0]);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("nothing turns, and every change is there at once", async ({ page }) => {
    await page.clock.install();
    await open(page);
    for (const state of [...states].reverse()) {
      await page.getByRole("button", { name: state, exact: true }).click();
      await hold(page);
      const own = await picture(page, state);
      expect((await picture(page, "one")).differs(own), state).toBeLessThan(0.002);
      // Once all is saved, the quiet one waits for its fade.
      if (state !== "saved") expect(await running(page), state).toBe(0);
    }
  });
});
