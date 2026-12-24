import { expect, type Locator, type Page, test } from "@playwright/test";
import { contrastNextToText, effectPage, testEffectPage } from "./page.js";

// Firefox reads from the machine whether there is a mouse, and a test machine may have none.
test.use({
  launchOptions: {
    firefoxUserPrefs: { "ui.primaryPointerCapabilities": 6, "ui.allPointerCapabilities": 6 },
  },
});

const { open } = effectPage("tilt-card");
testEffectPage("tilt-card", open, { scene: "Plan" });

const boxOf = async (root: Locator) => {
  const box = await root.boundingBox();
  if (!box) throw new Error("No box");
  return box;
};

/** Rests the mouse at a place on the card, from 0 to 1 each way, until the card has settled there. */
async function restAt(page: Page, root: Locator, across: number, down: number) {
  const { x, y, width, height } = await boxOf(root);
  await page.mouse.move(x + width * across, y + height * down);
  await page.waitForTimeout(700);
}

/** Read in a frame: Chromium may otherwise leave a transition standing on a page that asks for none. */
const opacity = (root: Locator, piece: string) =>
  root
    .locator(`[data-tilt-card-${piece}]`)
    .evaluate(
      (el) =>
        new Promise<number>((done) =>
          requestAnimationFrame(() => done(Number(getComputedStyle(el).opacity))),
        ),
    );

const transform = (root: Locator) => root.evaluate((el) => getComputedStyle(el).transform);

/** How far the card has turned and lit up, from 0 to 1. */
const light = (root: Locator) =>
  root.evaluate((el) =>
    Number((el as HTMLElement).style.getPropertyValue("--glowyx-tilt-card-light")),
  );

test("holds on at every edge, and turns once", async ({ page, browserName }) => {
  const root = await open(page, "Placed");
  const { x, y, width, height } = await boxOf(root);
  await root.evaluate((el) => {
    const seen = { times: 0 };
    Object.assign(window, { seen });
    new MutationObserver((records) => {
      for (const { oldValue } of records) if (oldValue === null) seen.times++;
    }).observe(el, { attributeFilter: ["data-tilting"], attributeOldValue: true });
  });
  const middle = { x: x + width / 2, y: y + height / 2 };
  const edges = [
    [x + 1, middle.y],
    [x + width - 1, middle.y],
    [middle.x, y + 1],
    [middle.x, y + height - 1],
  ] as const;
  for (const [i, [left, top]] of edges.entries()) {
    // Three stops along the edge, each long enough for the card to settle.
    for (const step of [2, 1, 0]) {
      await page.mouse.move(left + (i > 1 ? step : 0), top + (i > 1 ? 0 : step));
      await page.waitForTimeout(600);
      // A card that has let go is on its way down by now, and still has data-tilting.
      await expect.poll(() => light(root)).toBeGreaterThan(0.9);
    }
    // The side nearest the pointer has come forward: the card is still what the pointer is on.
    // WebKit's hit test puts the right and the bottom edge up to 4 px further in than it draws them.
    if (browserName !== "webkit") {
      const on = await page.evaluate(
        ([left, top]) =>
          document.elementFromPoint(left, top)?.closest("[data-glowyx-tilt-card]") != null,
        [left, top] as const,
      );
      expect(on).toBe(true);
    }
    expect(
      await page.evaluate(() => (window as unknown as { seen: { times: number } }).seen.times),
    ).toBe(i + 1);
    await page.mouse.move(5, 5);
    await expect(root).not.toHaveAttribute("data-tilting");
    expect(await transform(root)).toBe("none");
  }
});

test("a click near its corner lands on the button there", async ({ page }) => {
  const root = await open(page, "Corner");
  const button = await boxOf(page.getByRole("button"));
  await page.mouse.move(button.x + button.width - 6, button.y + button.height / 2);
  await expect(root).toHaveAttribute("data-tilting");
  await page.waitForTimeout(600);
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.locator("output")).toHaveText("1");
});

test("lies flat again when it is scrolled away from a still pointer", async ({ page }) => {
  const root = await open(page, "Placed");
  await restAt(page, root, 0.2, 0.3);
  await expect(root).toHaveAttribute("data-tilting");
  await page.mouse.wheel(0, 700);
  await expect(root).not.toHaveAttribute("data-tilting");
});

test("prints flat and plain, even while it is tilted", async ({ page }) => {
  const root = await open(page, "Placed");
  await restAt(page, root, 0.2, 0.3);
  expect(await transform(root)).toContain("matrix3d");
  await page.emulateMedia({ media: "print" });
  expect(await transform(root)).toBe("none");
  for (const piece of ["shadow", "glare", "paper"])
    await expect(root.locator(`[data-tilt-card-${piece}]`)).toBeHidden();
});

for (const [how, hydrate, reducedMotion] of [
  ["without script", "never", "no-preference"],
  ["under reduced motion", "now", "reduce"],
] as const) {
  test(`${how} it stays flat and its light fades in`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    const root = await open(page, "Placed", { hydrate });
    expect(await opacity(root, "glare")).toBe(0);
    await root.hover({ position: { x: 20, y: 20 } });
    for (const piece of ["glare", "shadow"]) await expect.poll(() => opacity(root, piece)).toBe(1);
    expect(await transform(root)).toBe("none");
  });
}

for (const dark of [false, true]) {
  test(`its muted text stays readable wherever the light is, ${dark ? "dark" : "light"}`, async ({
    page,
  }) => {
    const root = await open(page, "Placed", { dark });
    const text = root.locator("[data-slot=card-description]");
    for (const across of [0.05, 0.35, 0.65, 0.95]) {
      await restAt(page, root, across, 0.5);
      expect(await opacity(root, "glare")).toBeGreaterThan(0.99);
      const [worst] = await contrastNextToText(page, text, [0]);
      expect(worst).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test("its paper takes the card's own background", async ({ page }) => {
  const root = await open(page, "Muted");
  const paint = (el: Element) => getComputedStyle(el).backgroundColor;
  const own = await root.evaluate(paint);
  expect(await root.locator("[data-tilt-card-paper]").evaluate(paint)).toBe(own);
  await open(page, "Plan");
  expect(own).not.toBe(await root.evaluate(paint));
});

test("as one link it has a focus ring", async ({ page, browserName }) => {
  const root = await open(page, "Link");
  // WebKit's Tab leaves links out unless the reader asks for them.
  await page.keyboard.press(browserName === "webkit" ? "Shift" : "Tab");
  if (browserName === "webkit") await root.focus();
  await expect(root).toBeFocused();
  expect(await root.evaluate((el) => getComputedStyle(el).boxShadow)).toContain("3px");
  await expect(root).not.toHaveAttribute("data-tilting");
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "Safari has no forced colours");

  test("turns without its pieces", async ({ page }) => {
    const root = await open(page, "Placed");
    await restAt(page, root, 0.2, 0.3);
    expect(await transform(root)).toContain("matrix3d");
    for (const piece of ["shadow", "glare", "paper"])
      await expect(root.locator(`[data-tilt-card-${piece}]`)).toBeHidden();
  });
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true });

  test("a tap leaves it flat", async ({ page }) => {
    const root = await open(page, "Placed");
    await root.tap();
    await page.waitForTimeout(300);
    await expect(root).not.toHaveAttribute("data-tilting");
  });
});
