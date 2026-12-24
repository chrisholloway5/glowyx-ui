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

/** How long a popup takes from the first moment to the last, whether it travels, and from which size it grows. */
async function openingOf(page: Page, name: string, slot: string) {
  const popup = page.locator(`[data-slot="${slot}"]`);
  // By the browser's events: on a busy computer one frame may last longer than the whole change.
  await page.evaluate((slot) => {
    const seen = { time: 0, travel: false };
    Object.assign(window, { seen });
    const hear = ({ target, propertyName, elapsedTime }: TransitionEvent) => {
      if (!(target as Element).matches(`[data-slot="${slot}"]`)) return;
      if (propertyName === "transform" || propertyName === "translate") seen.travel = true;
      seen.time = Math.max(seen.time, elapsedTime * 1000);
    };
    document.addEventListener("transitionrun", hear, true);
    document.addEventListener("transitionend", hear, true);
  }, slot);
  await page.getByRole("button", { name, exact: true }).click();
  await expect(popup).toBeVisible();
  // It has arrived when it has left its start and nothing of it moves. Before that nothing moves either.
  const there = () =>
    popup.evaluate(
      (el) => !el.hasAttribute("data-starting-style") && el.getAnimations().length === 0,
    );
  await expect.poll(there).toBe(true);
  const { time, travel } = await page.evaluate(
    () =>
      new Promise<{ time: number; travel: boolean }>((resolve) =>
        requestAnimationFrame(() =>
          resolve((window as unknown as { seen: { time: number; travel: boolean } }).seen),
        ),
      ),
  );
  const scale = await popup.evaluate((el: HTMLElement) => {
    el.style.transition = "none";
    el.setAttribute("data-starting-style", "");
    const from = Number.parseFloat(getComputedStyle(el).scale);
    el.removeAttribute("data-starting-style");
    el.style.transition = "";
    return Number.isNaN(from) ? 1 : from;
  });
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
  return { time: Math.round(time), scale, travel };
}

const popups = { Menu: "menu-content", Popover: "popover-content", Dialog: "dialog-content" };

for (const name of names)
  test(`${name}: each popup comes and goes in its own time`, everywhere, async ({ page }) => {
    await open(page, "Popups", { root: `motion-${name}`, moving: true });
    for (const [button, slot] of Object.entries(popups)) {
      const { time, scale } = await openingOf(page, button, slot);
      const swings = name === "springy" && button !== "Menu";
      expect(time, button).toBe(Math.round(150 * (swings ? 2 : factors[name])));
      // In the calm one it only fades.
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
