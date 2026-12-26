import { expect, type Locator, test } from "@playwright/test";
import { contrastNextToText, itemPage, picture, testEffectPage } from "./page.js";

// Firefox can say here that the machine has no mouse, so that (hover: hover) is false, though the test
// moves one. 6 is a mouse: a fine pointer that can hover.
test.use({
  launchOptions: {
    firefoxUserPrefs: { "ui.primaryPointerCapabilities": 6, "ui.allPointerCapabilities": 6 },
  },
});

const { open } = itemPage("magnetic");
testEffectPage("magnetic", open, { scene: "Hero" });

/** How far it leans and how bright its light is, as the browser draws them. */
const drawn = (root: Locator) =>
  root.evaluate((el) => {
    const style = (piece: string) =>
      getComputedStyle(el.querySelector(`[data-magnetic-${piece}]`) as Element);
    const { m41, m42 } = new DOMMatrix(style("pull").transform);
    return { x: m41, y: m42, light: Number(style("light").opacity) };
  });

const boxOf = async (root: Locator) => {
  const box = await root.boundingBox();
  if (!box) throw new Error("No box");
  return box;
};

for (const dir of ["ltr", "rtl"] as const) {
  test(`leans towards the pointer and lets go beyond its reach, ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    const root = await open(page, "Pair", { dir });
    const box = await boxOf(root);
    const middle = box.y + box.height / 2;
    // Away from its neighbour.
    const way = dir === "ltr" ? -1 : 1;
    const edge = way < 0 ? box.x : box.x + box.width;
    await page.mouse.move(edge + way * 30, middle);
    await expect.poll(async () => Math.round((await drawn(root)).x * way)).toBe(8);
    await expect.poll(async () => (await drawn(root)).light).toBeCloseTo(0.8, 1);
    expect(await boxOf(root)).toEqual(box);
    await page.mouse.move(edge + way * 33, middle);
    await expect.poll(() => drawn(root)).toEqual({ x: 0, y: 0, light: 0 });
  });
}

test("a click lands wherever it was aimed, while the button moves", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Pair");
  const { x, y, width, height } = await boxOf(root);
  let clicks = 0;
  for (const across of [2, width - 2])
    for (const down of [2, height - 2])
      for (const wait of [30, 120, 600]) {
        await page.mouse.move(5, 5);
        await page.waitForTimeout(900);
        await page.mouse.move(x + across, y + down);
        await page.waitForTimeout(wait);
        await page.mouse.down();
        await page.mouse.up();
        clicks++;
      }
  await expect(page.locator("output")).toHaveText(String(clicks));
});

test("stays under a pointer that crosses it, however far it may move", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Far");
  const { x, y, width, height } = await boxOf(root);
  for (let turn = 1; turn <= 6; turn++) {
    const [from, to] = turn % 2 ? [y - 40, y + height - 4] : [y + height + 40, y + 4];
    await page.mouse.move(x + width / 2, from);
    await page.waitForTimeout(700);
    await page.mouse.move(x + width / 2, to, { steps: 12 });
    await page.waitForTimeout(150);
    await page.mouse.down();
    await page.mouse.up();
    await expect(page.locator("output")).toHaveText(String(turn));
  }
});

test("one light and one lean for two neighbours", { tag: "@engines" }, async ({ page }) => {
  const first = await open(page, "Pair");
  const second = page.locator("[data-glowyx-magnetic]").nth(1);
  const { x, y, width, height } = await boxOf(first);
  await page.evaluate(() => {
    const pulls = [...document.querySelectorAll("[data-magnetic-pull]")];
    const seen = { gap: Number.POSITIVE_INFINITY };
    Object.assign(window, { seen });
    const look = () => {
      const [a, b] = pulls.map((el) => el.getBoundingClientRect());
      if (a && b) seen.gap = Math.min(seen.gap, b.left - a.right);
      requestAnimationFrame(look);
    };
    look();
  });
  for (let turn = 0; turn < 4; turn++) {
    const to = x + width + (turn % 2 ? -10 : 26);
    await page.mouse.move(to, y + height / 2, { steps: 6 });
    await page.waitForTimeout(turn % 2 ? 80 : 160);
  }
  expect(
    await page.evaluate(() => (window as unknown as { seen: { gap: number } }).seen.gap),
  ).toBeGreaterThan(8);
  await page.mouse.move(x + width - 10, y + height / 2);
  await expect
    .poll(async () => [(await drawn(first)).light, (await drawn(second)).light])
    .toEqual([0.8, 0]);
});

test("goes back to rest when it is scrolled out of reach of a still pointer", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Pair");
  const { x, y } = await boxOf(root);
  await page.mouse.move(x + 20, y + 10);
  await expect.poll(async () => (await drawn(root)).light).toBeCloseTo(0.8, 1);
  await page.mouse.wheel(0, 100);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(100);
  await expect.poll(() => drawn(root)).toEqual({ x: 0, y: 0, light: 0 });
});

for (const [how, hydrate, reducedMotion] of [
  ["without script", "never", "no-preference"],
  ["under reduced motion", "now", "reduce"],
] as const) {
  test(`${how} it stays put and lights up on hover, but not round a disabled button`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    let root = await open(page, "Hero", { hydrate });
    await root.hover();
    await expect.poll(() => drawn(root)).toEqual({ x: 0, y: 0, light: 0.8 });
    await page.mouse.move(600, 500);
    root = await open(page, "Disabled", { hydrate });
    await root.hover({ force: true });
    await page.waitForTimeout(400);
    expect(await drawn(root)).toEqual({ x: 0, y: 0, light: 0 });
  });
}

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`its light goes out when a press starts the button loading, motion: ${reducedMotion}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    const root = await open(page, "Busy");
    await root.hover();
    await expect.poll(async () => (await drawn(root)).light).toBeCloseTo(0.8, 1);
    await page.mouse.down();
    await page.mouse.up();
    await expect(page.getByRole("button")).toHaveAttribute("aria-busy", "true");
    await expect.poll(async () => (await drawn(root)).light).toBe(0);
  });
}

test("fills its parent when it is told to, and its button with it", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Wide");
  expect((await boxOf(page.getByRole("button"))).width).toBe(300);
});

test("takes the room in a column, a grid and a row that its button takes alone", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Stretched");
  const all = await page.locator("main > div").evaluateAll((places) =>
    places.map((place) => {
      const [bare, root] = place.children;
      return [bare, root, root?.querySelector("button")].map((el) => {
        const { width, height } = el?.getBoundingClientRect() ?? new DOMRect();
        return { width: Math.round(width * 100) / 100, height: Math.round(height * 100) / 100 };
      });
    }),
  );
  expect(all).toHaveLength(3);
  for (const [bare, root, button] of all) {
    expect(root).toEqual(bare);
    expect(button).toEqual(bare);
  }
  expect(all.map(([bare]) => bare?.width === 300)).toEqual([true, true, false]);
});

for (const dark of [false, true]) {
  test(`its light leaves words without a background readable, ${dark ? "dark" : "light"}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, "Bare", { dark });
    for (const variant of [0, 1]) {
      const root = page.locator("[data-glowyx-magnetic]").nth(variant);
      const { x, y, width, height } = await boxOf(root);
      // On it, and beside it, where a ghost button has no fill of its own yet.
      for (const down of [height - 4, height + 20]) {
        await page.mouse.move(x + width * 0.8, y + down);
        await expect.poll(async () => (await drawn(root)).light).toBeCloseTo(0.8, 2);
        const [worst] = await contrastNextToText(page, root.getByRole("button"), [0]);
        expect(worst, `button ${variant}, pointer at ${down}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
}

/** WCAG's relative luminance of a colour in bytes. */
const luminance = (rgb: number[]) => {
  const [r = 0, g = 0, b = 0] = rgb.map((byte) => {
    const v = byte / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

for (const dark of [false, true]) {
  test(`small print 16 px away stays readable under its light, ${dark ? "dark" : "light"}`, {
    tag: "@engines",
  }, async ({ page }) => {
    // The page's clock stands still for each picture: the button springs past its place and back.
    await page.clock.install();
    const root = await open(page, "Caption", { dark });
    await page.clock.pauseAt(Date.now() + 60_000);
    const { x, y, width, height } = await boxOf(root);
    const caption = page.getByText("No card required");
    const area = await boxOf(caption);
    // The light lies over the words too, so the ink takes its colour as the paper does. Read both
    // as plain areas: edges of letters would count as neither.
    const fill = async (background: string) => {
      await caption.evaluate((el, value) => {
        el.style.color = "transparent";
        el.style.background = value;
      }, background);
      return picture(page, area);
    };
    const contrast = async () => {
      const ink = await fill("var(--muted-foreground)");
      const paper = await fill("transparent");
      let worst = Number.POSITIVE_INFINITY;
      for (let row = 0; row < ink.height; row++)
        for (let column = 0; column < ink.width; column++) {
          const a = luminance(ink.at(column, row));
          const b = luminance(paper.at(column, row));
          worst = Math.min(worst, (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
        }
      return worst;
    };
    /** Lets one frame pass, and says how far down the button leans then. */
    const next = async () => {
      await page.clock.runFor(16);
      return (await drawn(root)).y;
    };
    await page.mouse.move(x + width / 2, y + height + 30);
    await expect.poll(next).toBeGreaterThan(0);
    let top = 0;
    for (let now = await next(); now > top; now = await next()) top = now;
    expect(await contrast(), "at the top of its swing").toBeGreaterThanOrEqual(4.5);
    await page.clock.runFor(1500);
    const rest = await drawn(root);
    expect(rest.light).toBe(0.8);
    expect(top).toBeGreaterThan(rest.y * 1.15);
    expect(await contrast(), "at rest").toBeGreaterThanOrEqual(4.5);
  });
}

test("prints at rest and without its light", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Hero");
  await root.hover({ position: { x: 4, y: 4 } });
  await expect.poll(async () => (await drawn(root)).x).toBeLessThan(-1);
  await page.emulateMedia({ media: "print" });
  expect(await drawn(root)).toMatchObject({ x: 0, y: 0 });
  await expect(root.locator("[data-magnetic-light]")).toBeHidden();
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "Safari has no forced colours");

  test("leans without a light", { tag: "@engines" }, async ({ page }) => {
    const root = await open(page, "Hero");
    await root.hover({ position: { x: 4, y: 4 } });
    await expect.poll(async () => (await drawn(root)).x).toBeLessThan(-1);
    await expect(root.locator("[data-magnetic-light]")).toBeHidden();
  });
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true });

  test("nothing sticks after a tap", { tag: "@engines" }, async ({ page }) => {
    const root = await open(page, "Hero");
    await root.tap();
    await page.waitForTimeout(400);
    expect(await drawn(root)).toEqual({ x: 0, y: 0, light: 0 });
  });
});
