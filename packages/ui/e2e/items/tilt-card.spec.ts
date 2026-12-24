import { expect, type Locator, type Page, test } from "@playwright/test";
import { contrastNextToText, itemPage, picture, testEffectPage } from "./page.js";

// Firefox reads from the machine whether there is a mouse, and a test machine may have none.
test.use({
  launchOptions: {
    firefoxUserPrefs: { "ui.primaryPointerCapabilities": 6, "ui.allPointerCapabilities": 6 },
  },
});

const { open } = itemPage("tilt-card");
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

/** The least that it is lit in the next 40 frames. */
const leastLight = (root: Locator) =>
  root.evaluate(async (el) => {
    let least = 1;
    for (let i = 0; i < 40; i++) {
      await new Promise(requestAnimationFrame);
      const now = (el as HTMLElement).style.getPropertyValue("--glowyx-tilt-card-light");
      least = Math.min(least, Number(now));
    }
    return least;
  });

/**
 * Whether the browser draws perspective. Playwright's WebKit for Windows doesn't: it makes all of a
 * turned element equally smaller or larger, and its hit test does the same. There the edge that
 * should come nearer can lie a few pixels further in.
 */
const drawsDepth = (page: Page) =>
  page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.cssText =
      "position:fixed;z-index:99;left:0;top:0;width:600px;height:20px;transform:perspective(900px) rotateY(-6deg)";
    document.body.append(probe);
    // Its right edge comes nearer, and grows from 600 to about 608.
    const found = document.elementFromPoint(604, 10) === probe;
    probe.remove();
    return found;
  });

test("holds on at every edge, and turns once", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Placed");
  const { x, y, width, height } = await boxOf(root);
  await root.evaluate((el) => {
    const seen = { times: 0 };
    Object.assign(window, { seen });
    new MutationObserver((records) => {
      for (const { oldValue } of records) if (oldValue === null) seen.times++;
    }).observe(el, { attributeFilter: ["data-tilting"], attributeOldValue: true });
  });
  const depth = await drawsDepth(page);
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
      // A card that lets go still has data-tilting, and takes hold again after a few frames.
      await expect.poll(() => light(root)).toBe(1);
      expect(await leastLight(root)).toBeGreaterThan(0.995);
    }
    // The side nearest the pointer has come forward: the card is still what the pointer is on.
    if (depth) {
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

test("a click near its corner lands on the button there", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Corner");
  const button = await boxOf(page.getByRole("button"));
  await page.mouse.move(button.x + button.width - 6, button.y + button.height / 2);
  await expect(root).toHaveAttribute("data-tilting");
  await page.waitForTimeout(600);
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.locator("output")).toHaveText("1");
});

for (const width of [384, 560]) {
  test(`a click near the end of a small button lands on it, on a card of ${width} px`, {
    tag: "@engines",
  }, async ({ page }) => {
    const root = await open(page, "Icons");
    await root.evaluate((el, width) => {
      (el as HTMLElement).style.width = `${width}px`;
    }, width);
    // How far inside the end. Without perspective all of the card gets smaller, its ends the most.
    const inside = (await drawsDepth(page)) ? 3 : 8;
    const output = page.locator("output");
    for (const name of ["Edit", "Delete"]) {
      const other = page.getByRole("button", { name: name === "Edit" ? "Delete" : "Edit" });
      await page.mouse.move(5, 5);
      await expect(root).not.toHaveAttribute("data-tilting");
      const button = await boxOf(page.getByRole("button", { name }));
      const [right, bottom] = [button.x + button.width, button.y + button.height];
      for (const [end, x, y] of [
        ["right", right - inside, bottom - 14],
        ["bottom", right - 14, bottom - inside],
        ["left", button.x + 4, bottom - 14],
      ] as const) {
        await other.evaluate((el) => (el as HTMLElement).click());
        await expect(output).not.toHaveText(name);
        await page.mouse.move(x, y);
        await expect.poll(() => light(root)).toBeGreaterThan(0.9);
        await page.waitForTimeout(600);
        await page.mouse.down();
        await page.mouse.up();
        await expect(output, `${name}, ${end} end`).toHaveText(name);
      }
    }
  });
}

test("lies flat again under a dialog that was opened from it", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Under");
  await page.getByRole("button", { name: "Compare" }).click();
  await expect(root).toHaveAttribute("data-tilting");
  const dialog = await boxOf(page.getByRole("dialog"));
  const { x, y, width, height } = await boxOf(root);
  // Over the dialog and over the card, and then on the dimmed page beside the dialog.
  for (const [left, top] of [
    [dialog.x + 20, dialog.y + dialog.height / 2],
    [x + width - 40, y + height / 2],
  ] as const) {
    await page.mouse.move(left - 5, top);
    await page.mouse.move(left, top);
    await page.waitForTimeout(700);
    await expect(root).not.toHaveAttribute("data-tilting");
  }
});

test("lies flat again when it is scrolled away from a still pointer", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Placed");
  await restAt(page, root, 0.2, 0.3);
  await expect(root).toHaveAttribute("data-tilting");
  await page.mouse.wheel(0, 700);
  await expect(root).not.toHaveAttribute("data-tilting");
});

test("prints flat and plain, even while it is tilted", { tag: "@engines" }, async ({ page }) => {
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
  test(`${how} it stays flat and its light fades in`, { tag: "@engines" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    const root = await open(page, "Placed", { hydrate });
    expect(await opacity(root, "glare")).toBe(0);
    await root.hover({ position: { x: 20, y: 20 } });
    for (const piece of ["glare", "shadow"]) await expect.poll(() => opacity(root, piece)).toBe(1);
    expect(await transform(root)).toBe("none");
  });
}

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test(`its bright edge rests at 78%, off the words, with ${reducedMotion}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    const root = await open(page, "Placed");
    const box = await boxOf(root);
    await restAt(page, root, 0.5, 0.5);
    await expect.poll(() => opacity(root, "glare")).toBeGreaterThan(0.99);
    // The light alone: at the end of its bright edge there is far more red in it than blue.
    await page.addStyleTag({
      content: "[data-tilt-card-paper]{display:none}*{color:transparent!important}",
    });
    const row = await picture(page, { ...box, y: Math.round(box.y + box.height / 2), height: 1 });
    const warmth = Array.from({ length: Math.floor(row.width) }, (_, x) => {
      const [red = 0, , blue = 0] = row.at(x, 0);
      return red - blue;
    });
    // A gradient at 108 degrees, whose line is as long as the box is in that direction.
    const [sin, cos] = [Math.sin((72 * Math.PI) / 180), Math.cos((72 * Math.PI) / 180)];
    const line = box.width * sin + box.height * cos;
    const expected = box.width / 2 + (0.28 * line) / sin;
    expect(Math.abs(warmth.indexOf(Math.max(...warmth)) - expected)).toBeLessThan(5);
  });
}

for (const dark of [false, true]) {
  for (const [scene, what, texts] of [
    ["Inks", "muted, link and error text", "[data-ink]"],
    ["Muted", "muted text on a muted background", "[data-slot=card-description]"],
  ] as const) {
    test(`${what} stays readable wherever the light is, ${dark ? "dark" : "light"}`, {
      tag: "@engines",
    }, async ({ page }) => {
      const root = await open(page, scene, { dark });
      for (const across of [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95]) {
        await restAt(page, root, across, 0.5);
        await expect.poll(() => opacity(root, "glare")).toBeGreaterThan(0.99);
        for (const found of await contrastNextToText(page, root.locator(texts), [0]))
          expect(found, `pointer at ${across}`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
}

test("its paper takes the card's own background", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Muted");
  const paint = (el: Element) => getComputedStyle(el).backgroundColor;
  const own = await root.evaluate(paint);
  expect(await root.locator("[data-tilt-card-paper]").evaluate(paint)).toBe(own);
  await open(page, "Plan");
  expect(own).not.toBe(await root.evaluate(paint));
});

test("as one link it has a focus ring", { tag: "@engines" }, async ({ page, browserName }) => {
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

  test("turns without its pieces", { tag: "@engines" }, async ({ page }) => {
    const root = await open(page, "Placed");
    await restAt(page, root, 0.2, 0.3);
    expect(await transform(root)).toContain("matrix3d");
    for (const piece of ["shadow", "glare", "paper"])
      await expect(root.locator(`[data-tilt-card-${piece}]`)).toBeHidden();
  });
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true });

  test("a tap leaves it flat", { tag: "@engines" }, async ({ page }) => {
    const root = await open(page, "Placed");
    await root.tap();
    await page.waitForTimeout(300);
    await expect(root).not.toHaveAttribute("data-tilting");
  });
});
