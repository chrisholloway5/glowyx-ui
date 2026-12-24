import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture(
  "../items/use-enter-exit.fixture",
  `.fade{transition:opacity 600ms linear}
  .fade[data-starting-style],.fade[data-ending-style]{opacity:0}
  @keyframes out{to{opacity:0}}
  .frames[data-closed]{animation:out 400ms linear}
  @media (prefers-reduced-motion:reduce){.fade{transition:none}.frames[data-closed]{animation:none}}`,
);

/** Presses a button and notes how opaque the element is in each frame, until it rests or is gone. */
const watch = (page: Page, name: string) =>
  page.evaluate(async (name) => {
    const seen: number[] = [];
    [...document.querySelectorAll("button")].find((el) => el.textContent === name)?.click();
    const frame = () => new Promise(requestAnimationFrame);
    await frame();
    for (;;) {
      const element = document.querySelector(`.${name}`);
      if (!element) return [...seen, -1];
      seen.push(Number(getComputedStyle(element).opacity));
      if (element.getAnimations().length === 0 && seen.length > 3) return seen;
      await frame();
    }
  }, name);

test("fades in from nothing and out to nothing before it goes", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const entry = await watch(page, "fade");
  expect(entry[0]).toBeLessThan(0.5);
  expect(entry.at(-1)).toBe(1);
  const exit = await watch(page, "fade");
  expect(exit.at(-1)).toBe(-1);
  // It was drawn faint before it left, and never came back to full.
  expect(exit.at(-2)).toBeLessThan(0.5);
  expect(exit.slice(3, -1).every((opacity) => opacity < 1)).toBe(true);
  await expect(page.getByTestId("fade-gone")).toHaveText("1");
});

test("never shows whole for a frame at the end of keyframes", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await watch(page, "frames");
  const exit = await watch(page, "frames");
  expect(exit.at(-1)).toBe(-1);
  expect(exit.at(-2)).toBeLessThan(0.7);
});

test("turns round on its way out, with nothing to press meanwhile", async ({ page }) => {
  await open(page);
  await watch(page, "fade");
  const toggle = page.getByRole("button", { name: "fade", exact: true });
  const inside = page.getByRole("button", { name: "Inside fade" });
  await expect(inside).toBeVisible();
  const same = await page.getByTestId("fade").elementHandle();
  // Both presses in the page, so that the second comes well before the way out has ended.
  const turned = await toggle.evaluate(async (button: HTMLButtonElement) => {
    button.click();
    await new Promise((resolve) => setTimeout(resolve, 200));
    const element = document.querySelector(".fade") as HTMLElement;
    const inert = element.inert;
    button.click();
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    return { inert, opacity: Number(getComputedStyle(element).opacity) };
  });
  expect(turned.inert).toBe(true);
  expect(turned.opacity).toBeGreaterThan(0.1);
  await expect(page.getByTestId("fade")).toHaveCSS("opacity", "1");
  expect(await same?.evaluate((el) => el.isConnected && !(el as HTMLElement).inert)).toBe(true);
  await expect(page.getByTestId("fade-gone")).toHaveText("0");
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("is gone at once", async ({ page }) => {
    await open(page);
    await watch(page, "fade");
    expect(await watch(page, "fade")).toEqual([-1]);
  });
});
