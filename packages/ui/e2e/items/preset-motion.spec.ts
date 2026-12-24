import { expect, type Page, test } from "@playwright/test";
import { inPart, shapePage, styles } from "./shape-page.js";

const { open, wear } = shapePage("preset-motion");
const everywhere = { tag: "@engines" };

/** Each class with its factor on the time of what moves. */
const factors = { none: 0, calm: 1.3, normal: 1, quick: 0.6, springy: 1 } as const;
const names = Object.keys(factors) as (keyof typeof factors)[];

const timeOf = async (page: Page, part: "outer" | "inner", id: string) => {
  const [time = ""] = await styles(inPart(page, part, id), "transition-duration");
  return Number.parseFloat(time) * (time.endsWith("ms") ? 1 : 1000);
};

test(
  "the time of every control follows, also in a part inside another",
  everywhere,
  async ({ page }) => {
    await open(page, "Nested", { moving: true });
    const ids = ["button", "toggle", "input", "checkbox", "tab"];
    const own: Record<string, number> = {};
    for (const id of ids) own[id] = await timeOf(page, "outer", id);
    expect(own.button).toBe(150);
    for (const outer of names)
      for (const inner of names) {
        await wear(page, { outer: `motion-${outer}`, inner: `motion-${inner}` });
        for (const id of ids) {
          expect(await timeOf(page, "outer", id), `${id}, ${outer}`).toBeCloseTo(
            (own[id] ?? 0) * factors[outer],
            1,
          );
          expect(await timeOf(page, "inner", id), `${id}, ${inner} in ${outer}`).toBeCloseTo(
            (own[id] ?? 0) * factors[inner],
            1,
          );
        }
      }
  },
);

test("a factor of one's own does beside any of them", async ({ page }) => {
  await open(page, "Nested", { moving: true });
  await page.evaluate(() => document.documentElement.style.setProperty("--glowyx-motion", "0.8"));
  expect(await timeOf(page, "outer", "button"), "without a class").toBe(150);
  await wear(page, { root: "motion-normal" });
  expect(await timeOf(page, "outer", "button")).toBeCloseTo(120, 1);
});

/** How long a popup takes from the first moment to the last, and from which size it grows. */
async function openingOf(page: Page, name: string, slot: string) {
  const popup = page.locator(`[data-slot="${slot}"]`);
  await page.evaluate((slot) => {
    const seen: { time: number; scale: number[]; travel: boolean } = {
      time: 0,
      scale: [],
      travel: false,
    };
    Object.assign(window, { seen });
    const watch = () => {
      const el = document.querySelector(`[data-slot="${slot}"]`);
      for (const move of el?.getAnimations() ?? []) {
        const { transitionProperty: property } = move as CSSTransition;
        seen.time = Math.max(seen.time, Number(move.effect?.getTiming().duration ?? 0));
        if (property === "transform" || property === "translate") seen.travel = true;
        if (property === "scale") {
          const [from] = (move.effect as KeyframeEffect).getKeyframes();
          seen.scale.push(Number.parseFloat(String(from?.scale)));
        }
      }
      requestAnimationFrame(watch);
    };
    watch();
  }, slot);
  await page.getByRole("button", { name, exact: true }).click();
  await expect(popup).toBeVisible();
  await expect(popup).toHaveCSS("opacity", "1");
  await expect.poll(() => popup.evaluate((el) => el.getAnimations().length)).toBe(0);
  const seen = await page.evaluate(
    () => (window as unknown as { seen: { time: number; scale: number[]; travel: boolean } }).seen,
  );
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
  return { time: Math.round(seen.time), scale: Math.min(1, ...seen.scale), travel: seen.travel };
}

const popups = { Menu: "menu-content", Popover: "popover-content", Dialog: "dialog-content" };

for (const name of names)
  test(`${name}: each popup comes and goes in its own time`, everywhere, async ({ page }) => {
    await open(page, "Popups", { root: `motion-${name}`, moving: true });
    for (const [button, slot] of Object.entries(popups)) {
      const { time, scale } = await openingOf(page, button, slot);
      const swings = name === "springy" && button !== "Menu";
      expect(time, button).toBe(Math.round(150 * (swings ? 2 : factors[name])));
      // Without a time nothing has a start, and in the calm one it only fades.
      expect(scale, button).toBe(name === "none" || name === "calm" ? 1 : 0.95);
    }
    const drawer = await openingOf(page, "Drawer", "drawer-content");
    expect(drawer.travel).toBe(name !== "none" && name !== "calm");
    expect(drawer.time).toBe(Math.round(150 * factors[name]));
  });

test("a button gives way under a press in the springy one", async ({ page }) => {
  await open(page, "Nested", { outer: "motion-springy", inner: "motion-normal", moving: true });
  for (const [part, scale] of [
    ["outer", "0.97"],
    ["inner", "1"],
  ] as const) {
    await inPart(page, part, "button").hover();
    await page.mouse.down();
    await expect(inPart(page, part, "button")).toHaveCSS("scale", scale);
    await page.mouse.up();
  }
});

test(
  "who asks the system for less motion gets none in any of them",
  everywhere,
  async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "Popups", { moving: true });
    for (const name of names) {
      await wear(page, { root: `motion-${name}` });
      for (const [button, slot] of Object.entries({ ...popups, Drawer: "drawer-content" }))
        expect((await openingOf(page, button, slot)).time, `${button}, ${name}`).toBe(0);
    }
  },
);

test("a sign that something works goes on without movement", async ({ page }) => {
  await open(page, "Nested", { moving: true });
  const sign = await page.evaluateHandle(() => {
    const el = document.createElement("span");
    el.className = "animate-spin";
    document.querySelector("[data-testid=outer]")?.prepend(el);
    return el;
  });
  const nameOf = () => sign.evaluate((el) => getComputedStyle(el).animationName);
  const own = await nameOf();
  await wear(page, { root: "motion-none" });
  expect(await nameOf()).toBe("glowyx-motion-work");
  await wear(page, { root: "motion-none", outer: "motion-normal" });
  expect(await nameOf()).toBe(own);
});
