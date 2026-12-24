import { expect, type Page, test } from "@playwright/test";
import { contrastNextToText, itemPage, testEffectPage, worstContrast } from "./page.js";

const { open } = itemPage("particles");
// Its checks of `paused` and of an effect out of view look for animations. Those below look at the canvas.
testEffectPage("particles", open, { scene: "Hero" });

const canvas = (page: Page) => page.locator("[data-glowyx-particles] canvas");
const picture = (page: Page) =>
  canvas(page).evaluate((el) => (el as HTMLCanvasElement).toDataURL());
/** Whether the canvas shows something new after 300 ms. */
async function moves(page: Page): Promise<boolean> {
  const before = await picture(page);
  await page.waitForTimeout(300);
  return (await picture(page)) !== before;
}

test("fills its section, lets clicks through, and is gone on paper and in forced colours", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  const root = await open(page, "Hero");
  const section = page.locator("section");
  expect(await root.boundingBox()).toEqual(await section.boundingBox());
  // Nothing but light is in the corner, so a click there is the section's.
  const hit = await section.evaluate((el) => {
    const { right, bottom } = el.getBoundingClientRect();
    return document.elementFromPoint(right - 4, bottom - 4) === el;
  });
  expect(hit).toBe(true);
  await page.emulateMedia({ media: "print" });
  await expect(root).toBeHidden();
  if (browserName === "webkit") return; // It has no forced colours.
  await page.emulateMedia({ media: "screen", forcedColors: "active" });
  await expect(root).toBeHidden();
});

test("paused holds the dust, after a resize too, and it goes on when it is played", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Hero");
  await expect.poll(() => moves(page)).toBe(true);
  await page.getByRole("button", { name: "Pause motion" }).click();
  await page.waitForTimeout(100);
  expect(await moves(page)).toBe(false);
  await page.setViewportSize({ width: 900, height: 720 });
  await page.waitForTimeout(100);
  expect(await moves(page)).toBe(false);
  await page.getByRole("button", { name: "Resume motion" }).click();
  await expect.poll(() => moves(page)).toBe(true);
});

test("stands still while it is scrolled away", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Hero");
  await expect.poll(() => moves(page)).toBe(true);
  await page.evaluate(() => {
    document.body.style.paddingBottom = "300vh";
    window.scrollTo(0, document.body.scrollHeight);
  });
  await expect.poll(() => moves(page)).toBe(false);
});

test("holds still under reduced motion, whatever the pointer does", { tag: "@engines" }, async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Follow");
  await page.evaluate(() => window.scrollTo(0, 300));
  expect(await moves(page)).toBe(false);
  const before = await picture(page);
  const box = await page.getByRole("button", { name: "Start" }).boundingBox();
  if (!box) throw new Error("No button");
  await page.mouse.move(box.x - 40, box.y);
  await page.mouse.move(box.x + box.width + 40, box.y, { steps: 5 });
  await page.waitForTimeout(300);
  expect(await picture(page)).toBe(before);
});

test("shows light and dust without script", { tag: "@engines" }, async ({ page }) => {
  for (const [dark, opacity] of [
    [false, 0.09],
    [true, 0.18],
  ] as const) {
    const root = await open(page, "Hero", { hydrate: "never", dark });
    await page.waitForTimeout(2000);
    await expect(root.locator("svg")).toBeVisible();
    const drawn = await canvas(page).evaluate((el) => {
      const pixels = (el as HTMLCanvasElement).getContext("2d")?.getImageData(0, 0, 300, 150).data;
      return pixels?.some((value) => value > 0);
    });
    expect(drawn).toBe(false);
    const light = root.locator("[data-particles-light]");
    const [all, one] = [await root.boundingBox(), await light.boundingBox()];
    if (!all || !one) throw new Error("No box");
    expect(Math.abs(one.x + one.width / 2 - all.x - 0.7 * all.width)).toBeLessThan(1);
    expect(Math.abs(one.y + one.height / 2 - all.y - 0.34 * all.height)).toBeLessThan(1);
    const shown = await light.evaluate((el) => Number(getComputedStyle(el).opacity));
    expect(shown).toBeCloseTo(opacity, 2);
  }
});

test("the light is as large as its own section asks for, not the window", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Hero", { hydrate: "never" });
  // 65% of the longer side, from 300 to 850 px. 65% of the window's would be 832.
  expect(page.viewportSize()?.width).toBe(1280);
  for (const [width, height, size] of [
    [700, 480, 455],
    [200, 600, 390],
    [280, 180, 300],
    [1400, 480, 850],
  ] as const) {
    await page.locator("section").evaluate(
      (el, [width, height]) => {
        Object.assign(el.style, { width: `${width}px`, height: `${height}px` });
      },
      [width, height] as const,
    );
    const box = await root.locator("[data-particles-light]").boundingBox();
    expect(Math.abs((box?.width ?? 0) - size)).toBeLessThan(1);
    expect(Math.abs((box?.height ?? 0) - size)).toBeLessThan(1);
  }
});

test("the canvas takes over with the same specks in the same places", { tag: "@engines" }, async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const root = await open(page, "Hero", { hydrate: "never" });
  const circles = await root.locator("svg g:first-of-type circle").evaluateAll((all) =>
    all.map((circle) => {
      const box = circle.getBoundingClientRect();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    }),
  );
  expect(circles.length).toBeGreaterThan(10);
  await open(page, "Hero");
  await expect(root.locator("svg")).toHaveCount(0);
  const missing = await canvas(page).evaluate((el, circles) => {
    const box = el.getBoundingClientRect();
    const copy = document.createElement("canvas");
    copy.width = el.clientWidth;
    copy.height = el.clientHeight;
    const context = copy.getContext("2d", { willReadFrequently: true });
    context?.drawImage(el as HTMLCanvasElement, 0, 0);
    return circles.filter(({ x, y }) => {
      const at = context?.getImageData(Math.round(x - box.x) - 1, Math.round(y - box.y) - 1, 3, 3);
      return !at?.data.some((value) => value > 0);
    });
  }, circles);
  expect(missing).toEqual([]);
});

test("takes on another theme while it stands still", { tag: "@engines" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Hero");
  const before = await picture(page);
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  await expect.poll(() => picture(page)).not.toBe(before);

  await open(page, "Hero");
  expect(await picture(page)).toBe(before);
  await page.addStyleTag({ content: ":root{--foreground:oklch(0.6 0.2 140)}" });
  await expect.poll(() => picture(page)).not.toBe(before);
});

// Specks and halos that lie on one another would add up, and the words over them could no longer be read.
test("no speck is stronger than its ink, however many meet", { tag: "@engines" }, async ({
  page,
}) => {
  for (const [dark, strongest] of [
    [false, 0.85],
    [true, 0.55],
  ] as const) {
    await open(page, "Bare", { dark });
    await expect.poll(() => moves(page)).toBe(true);
    const found = await canvas(page).evaluate((el) => {
      const { width, height } = el as HTMLCanvasElement;
      const paper = document.createElement("canvas");
      paper.width = width;
      paper.height = height;
      const copy = paper.getContext("2d", { willReadFrequently: true });
      copy?.drawImage(el as HTMLCanvasElement, 0, 0);
      let [most, at] = [0, 0];
      copy?.getImageData(0, 0, width, height).data.forEach((value, i) => {
        if (i % 4 === 3 && value > most) [most, at] = [value, (i - 3) / 4];
      });
      // What is around it, and the inks as the page has them, to see how it came to be too strong.
      const [x, y] = [at % width, Math.floor(at / width)];
      const near = copy?.getImageData(x - 4, y - 4, 9, 9).data.filter((_, i) => i % 4 === 3) ?? [];
      const rows = Array.from({ length: 9 }, (_, row) => [...near.slice(row * 9, row * 9 + 9)]);
      const colour = [...(copy?.getImageData(x, y, 1, 1).data ?? [])];
      const inks = [...document.querySelectorAll("[data-particles-ink]")].map(
        (ink) => getComputedStyle(ink).opacity,
      );
      // Whether this browser takes a disc away from what is there, which is how the specks keep apart.
      const pen = Object.assign(document.createElement("canvas"), {
        width: 9,
        height: 9,
      }).getContext("2d") as CanvasRenderingContext2D;
      const disc = () => {
        pen.beginPath();
        pen.arc(4.5, 4.5, 4, 0, 2 * Math.PI);
        pen.fill();
      };
      disc();
      pen.globalCompositeOperation = "destination-out";
      disc();
      const takesAway = pen.getImageData(4, 4, 1, 1).data[3] === 0;
      const around = `${colour} at ${x},${y} of ${width} × ${height}, inks ${inks}, takes away: ${takesAway}\n${rows.join("\n")}`;
      return { most: most / 255, around, takesAway };
    });
    expect(found.most, found.around).toBeGreaterThan(strongest - 0.1);
    // WebKit's build for Linux doesn't, so there two of them add up.
    expect(found.most, found.around).toBeLessThan(found.takesAway ? strongest + 0.07 : 0.99);
  }
});

/** Blue pixels of the canvas in a square of 200 px round a point of the window. */
const blueNear = (page: Page, x: number, y: number) =>
  canvas(page).evaluate(
    (el, at) => {
      const canvas = el as HTMLCanvasElement;
      const box = canvas.getBoundingClientRect();
      const ratio = canvas.width / box.width;
      const [left, top] = [(at.x - box.x - 100) * ratio, (at.y - box.y - 100) * ratio];
      // Copied first: Chromium warns about a canvas that is read twice, and a warning fails the test.
      const copy = document.createElement("canvas");
      copy.width = copy.height = Math.round(200 * ratio);
      const context = copy.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("No 2D context");
      context.drawImage(canvas, -left, -top);
      const pixels = context.getImageData(0, 0, copy.width, copy.height).data;
      let blue = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const [red = 0, , blueness = 0, alpha = 0] = pixels.subarray(i, i + 4);
        if (alpha > 20 && blueness - red > 60) blue++;
      }
      return blue;
    },
    { x, y },
  );

test("the light comes to the mouse, over a button and in a scrolled page", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Follow");
  await page.evaluate(() => window.scrollTo(0, 300));
  const box = await page.getByRole("button", { name: "Start" }).boundingBox();
  if (!box) throw new Error("No button");
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  expect(await blueNear(page, x, y)).toBeLessThan(20);
  await page.mouse.move(x, y, { steps: 5 });
  // On its own way the light would come past here too, sooner or later, but not stop.
  const away = () =>
    page.locator("[data-particles-light]").evaluate(
      (el, at) => {
        const box = el.getBoundingClientRect();
        return Math.hypot(box.x + box.width / 2 - at.x, box.y + box.height / 2 - at.y);
      },
      { x, y },
    );
  await expect.poll(away).toBeLessThan(2);
  await expect.poll(() => blueNear(page, x, y)).toBeGreaterThan(100);
  expect(await away()).toBeLessThan(2);
});

/** What `measure` finds 0, 8 and 20 seconds after the dust began to move. */
async function overTime(page: Page, measure: () => Promise<number[]>): Promise<number[]> {
  await expect(page.locator("[data-glowyx-particles]")).not.toHaveAttribute("data-paused");
  const found = await measure();
  for (const wait of [8000, 12_000]) {
    await page.clock.runFor(wait);
    found.push(...(await measure()));
  }
  return found;
}

for (const dark of [false, true]) {
  const mode = dark ? "dark" : "light";

  for (const width of [960, 320]) {
    test(`text over the dust stays readable, ${mode}, ${width} px`, { tag: "@engines" }, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 480 });
      await page.clock.install();
      await open(page, "Hero", { dark });
      const words = page.locator("h1, p");
      const found = await overTime(page, () => contrastNextToText(page, words, [0]));
      expect(Math.min(...found)).toBeGreaterThanOrEqual(4.5);
    });
  }

  test(`the marks keep to their limits, ${mode}`, { tag: "@engines" }, async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 480 });
    await page.clock.install();
    const worst = async (colour: string) => [
      await worstContrast(page, page.locator("section"), colour, [0]),
    ];
    // At full strength they are for behind large type.
    await open(page, "Bare", { dark });
    const large = await overTime(page, () => worst("var(--foreground)"));
    expect(Math.min(...large)).toBeGreaterThanOrEqual(3);
    // The light by itself is broad, and keeps the stricter rule.
    await page.addStyleTag({ content: "canvas{visibility:hidden}" });
    const [alone] = await worst("var(--muted-foreground)");
    expect(alone).toBeGreaterThanOrEqual(4.5);
    await open(page, "Faint", { dark });
    const faint = await overTime(page, () => worst("var(--muted-foreground)"));
    expect(Math.min(...faint)).toBeGreaterThanOrEqual(4.5);
  });
}
