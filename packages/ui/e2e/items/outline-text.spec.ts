import { expect, type Locator, type Page, test } from "@playwright/test";
import { needs } from "./engines.js";
import { expectNothingMoves, itemPage, picture, pieces } from "./page.js";

const { open } = itemPage("outline-text");

const u16 = (...all: number[]) => all.flatMap((n) => [(n >> 8) & 255, n & 255]);
const zeros = (count: number) => Array.from({ length: count }, () => 0);

/**
 * A font with one letter: an A of two bars that overlap, as variable fonts draw theirs. One made here
 * is the same on every machine.
 */
function crossedFont(): string {
  const xs = [400, 400, 600, 600, 100, 100, 900, 900];
  const ys = [0, 700, 700, 0, 250, 450, 450, 250];
  const steps = (all: number[]) => u16(...all.map((n, i) => n - (all[i - 1] ?? 0)));
  const letter = [
    ...u16(2, 100, 0, 900, 700, 3, 7, 0),
    ...xs.map(() => 1),
    ...steps(xs),
    ...steps(ys),
  ];
  const tables: Record<string, number[]> = {
    "OS/2": [
      ...u16(0, 1000, 400, 5, 0, ...zeros(10), 0),
      ...zeros(30),
      ...u16(64, 65, 65, 800, -200, 0, 800, 200),
    ],
    cmap: [
      ...u16(0, 1, 3, 1, 0, 12),
      ...u16(4, 32, 0, 4, 4, 1, 0, 65, 0xffff, 0, 65, 0xffff, 1 - 65, 1, 0, 0),
    ],
    glyf: letter,
    head: [
      ...u16(1, 0, 1, 0, 0, 0, 0x5f0f, 0x3cf5, 3, 1000),
      ...zeros(16),
      ...u16(100, 0, 900, 700, 0, 8, 2, 0, 0),
    ],
    hhea: u16(1, 0, 800, -200, 0, 1000, 0, 0, 900, 1, 0, 0, 0, 0, 0, 0, 0, 2),
    hmtx: u16(1000, 0, 1000, 100),
    loca: u16(0, 0, letter.length / 2),
    maxp: u16(1, 0, 2, 8, 2, 0, 0, 2, ...zeros(8)),
    name: u16(0, 0, 6),
    post: [...u16(3, 0), ...zeros(28)],
  };
  const names = Object.keys(tables);
  const directory = u16(1, 0, names.length, 128, 3, names.length * 16 - 128);
  const body: number[] = [];
  for (const name of names) {
    const table = tables[name] ?? [];
    const at = 12 + names.length * 16 + body.length;
    directory.push(...Buffer.from(name), ...u16(0, 0, 0, at, 0, table.length));
    body.push(...table, ...zeros((4 - (table.length % 4)) % 4));
  }
  return Buffer.from([...directory, ...body]).toString("base64");
}

const boxOf = async (el: Locator) => {
  const box = await el.boundingBox();
  if (!box) throw new Error("No box");
  return box;
};
/** How many pixels of the word are dark. */
async function darkness(page: Page, root: Locator): Promise<number> {
  const { x, y, width, height } = await boxOf(root);
  const image = await picture(page, {
    x: Math.floor(x),
    y: Math.floor(y),
    width: Math.ceil(width),
    height: Math.ceil(height),
  });
  let dark = 0;
  for (let row = 0; row < image.height; row++) {
    for (let at = 0; at < image.width; at++) if ((image.at(at, row)[1] ?? 255) < 110) dark++;
  }
  return dark;
}
const ink = (root: Locator) => root.locator("[data-outline-text-layer=ink]");
/** Rounded, because engines tell the same length with more or fewer digits. */
const clip = (root: Locator) =>
  ink(root).evaluate((el) =>
    getComputedStyle(el).clipPath.replace(/\d+\.\d+/g, (length) => String(+(+length).toFixed(2))),
  );

test("shows no line where the shapes of a letter cross", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Crossing");
  await page.addStyleTag({
    content: `@font-face{font-family:Crossed;src:url(data:font/ttf;base64,${crossedFont()})}`,
  });
  await page.evaluate(() => document.fonts.load("200px Crossed", "A"));
  expect(await page.evaluate(() => document.fonts.check("200px Crossed", "A"))).toBe(true);
  /** The darkest pixel along the bar, through the place where the other one crosses it. */
  const darkest = async (id: string) => {
    const { x, y, width } = await boxOf(page.locator(id));
    expect(Math.round(width)).toBe(200);
    const line = await picture(page, {
      x: Math.round(x) + 40,
      y: Math.round(y) + 90,
      width: 120,
      height: 1,
    });
    return Math.min(...Array.from({ length: line.width }, (_, at) => line.at(at, 0)[1] ?? 0));
  };
  expect(await darkest("#clean")).toBeGreaterThan(240);
  // What it would be otherwise, so that the line above says something.
  expect(await darkest("#crossed")).toBeLessThan(120);
});

test("the ink lies on the letters, after a resize too", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Over");
  for (const width of [800, 330]) {
    await page.setViewportSize({ width, height: 700 });
    const [below, above] = [await boxOf(root), await boxOf(ink(root))];
    for (const side of ["x", "y", "width", "height"] as const) {
      expect(Math.abs(below[side] - above[side]), side).toBeLessThan(0.5);
    }
    // Several lines, or it wouldn't show that they break in the same places.
    expect(below.height).toBeGreaterThan(130);
    const image = await picture(page, {
      x: Math.floor(below.x),
      y: Math.floor(below.y),
      width: Math.floor(below.width),
      height: Math.floor(below.height),
    });
    let red = 0;
    let blue = 0;
    for (let y = 0; y < image.height; y++) {
      for (let x = 0; x < image.width; x++) {
        const [r = 0, , b = 0] = image.at(x, y);
        if (r - b > 100) red++;
        if (b - r > 100) blue++;
      }
    }
    expect(blue).toBeGreaterThan(1000);
    expect(red).toBe(0);
  }
});

test("is copied once", { tag: "@engines" }, async ({ page }) => {
  await open(page, "View");
  const copied = await page.evaluate(() => {
    getSelection()?.selectAllChildren(document.body);
    return getSelection()?.toString().trim();
  });
  expect(copied).toBe("Harbour");
});

test("runs in before a script comes, and is full in the end", async ({ page }) => {
  const root = await open(page, "View", { hydrate: "never" });
  const running = await ink(root).evaluate((el) => el.getAnimations().length);
  expect(running).toBe(1);
  await root.evaluate((el) => {
    for (const animation of el.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = 5000;
    }
  });
  const half = await darkness(page, root);
  await root.evaluate((el) => {
    for (const animation of el.getAnimations({ subtree: true })) animation.finish();
  });
  const full = await darkness(page, root);
  expect(half).toBeLessThan(full * 0.8);
  expect(half).toBeGreaterThan(full * 0.3);
});

test("fills with the link around it, by mouse and by keyboard, and empties again", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Link");
  const empty = await clip(root);
  await page.getByRole("link").hover();
  await expect.poll(() => clip(root)).toBe("inset(-19.2px)");
  await page.mouse.move(0, 0);
  await expect.poll(() => clip(root)).toBe(empty);
  await page.getByRole("link").focus();
  await page.keyboard.press("Shift");
  await expect.poll(() => clip(root)).toBe("inset(-19.2px)");
});

test("runs in and out as filled changes", async ({ page }) => {
  const root = await open(page, "Switched");
  const empty = await clip(root);
  const button = page.getByRole("button");
  await button.click();
  await expect.poll(() => clip(root)).toBe("inset(-19.2px)");
  await button.click();
  expect(await clip(root)).not.toBe(empty);
  await expect.poll(() => clip(root)).toBe(empty);
});

for (const [scene, where] of [
  ["Footer", "on the last line of a page"],
  ["Middle", "in the middle of the window"],
] as const) {
  test(`is full ${where}, and empty before`, { tag: "@engines" }, async ({ page }) => {
    const root = await open(page, scene);
    const height = page.viewportSize()?.height ?? 0;
    const scrollTo = async (top: number) => {
      await page.evaluate((top) => window.scrollTo(0, top), top);
      await expect.poll(() => page.evaluate(() => Math.round(scrollY))).toBeGreaterThan(top - 2);
    };
    const { y } = await boxOf(root);
    await scrollTo(y - height + 8);
    const empty = await darkness(page, root);
    const end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    await scrollTo(Math.min(end, Math.ceil(y - height / 2 + 40)));
    const shown = () => darkness(page, root);
    // The same word without any motion is full by itself.
    await expect.poll(shown).toBeGreaterThan(empty * 1.5);
    const full = await shown();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect.poll(async () => ink(root).evaluate((el) => el.getAnimations().length)).toBe(0);
    expect(Math.abs((await shown()) - full)).toBeLessThan(full * 0.01);
  });
}

test("a mouse brings a patch of ink, a finger none, and nothing runs at rest", {
  tag: "@engines",
}, async ({ page }) => {
  await page.addInitScript(() => {
    const ask = window.requestAnimationFrame.bind(window);
    Object.assign(window, { asked: 0 });
    window.requestAnimationFrame = (call) => {
      (window as unknown as { asked: number }).asked++;
      return ask(call);
    };
  });
  const root = await open(page, "Pointer");
  const { x, y, width, height } = await boxOf(root);
  const empty = await darkness(page, root);
  const firstLetter = async () => {
    const row = await picture(page, {
      x: Math.round(x),
      y: Math.round(y + height / 2),
      width: 30,
      height: 1,
    });
    return Array.from({ length: row.width }, (_, at) => row.at(at, 0));
  };
  const first = await firstLetter();
  const asked = () => page.evaluate(() => (window as unknown as { asked: number }).asked);

  const before = await asked();
  await root.dispatchEvent("pointermove", {
    pointerType: "touch",
    clientX: x + width / 2,
    clientY: y + height / 2,
    bubbles: true,
  });
  expect(await asked()).toBe(before);

  await page.mouse.move(x + width / 2, y + height / 2, { steps: 3 });
  await expect.poll(() => darkness(page, root)).toBeGreaterThan(empty * 1.3);
  // Only near the pointer: the first letter is as empty as it was.
  expect(await firstLetter()).toEqual(first);
  await page.mouse.move(5, 5);
  await expect.poll(() => darkness(page, root)).toBe(empty);
  let last = -1;
  await expect
    .poll(async () => {
      const now = await asked();
      const same = now === last;
      last = now;
      return same;
    })
    .toBe(true);
});

test("is full at once under reduced motion", { tag: "@engines" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expectNothingMoves(page, () => open(page, "View"));
  expect(await clip(page.locator("[data-glowyx-outline-text]"))).toBe("inset(-19.2px)");
});

test("an app's reset changes nothing about it", async ({ page }) => {
  const plain = await pieces(await open(page, "View", { hydrate: "never" }), "outline-text");
  const reset = await pieces(
    await open(page, "View", { hydrate: "never", host: "reset" }),
    "outline-text",
  );
  expect(reset).toEqual(plain);
});

test("prints the outline without its ink, black on white in dark mode too", async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  const root = await open(page, "View", { dark: true });
  const [fill, line] = await root.evaluate((el) => {
    const style = getComputedStyle(el);
    return ["-webkit-text-fill-color", "-webkit-text-stroke-color"].map((name) =>
      style.getPropertyValue(name),
    );
  });
  expect([fill, line]).toEqual(["rgb(255, 255, 255)", "rgb(0, 0, 0)"]);
  await expect(ink(root)).toBeHidden();
});

test.describe("in forced colours", () => {
  test.use({ contextOptions: { forcedColors: "active" } });
  // In the dark theme the letters' own colour is nearly that of the page here, which is white.
  test("the letters are normal ones, in the dark theme too", async ({ page, browserName }) => {
    needs("forced colours", browserName);
    const root = await open(page, "View", { dark: true });
    await expect(ink(root)).toBeHidden();
    const found = await darkness(page, root);
    await root.evaluate((el) => {
      el.style.setProperty("-webkit-text-fill-color", "CanvasText");
      el.style.setProperty("-webkit-text-stroke", "0");
    });
    expect(found).toBe(await darkness(page, root));
    expect(found).toBeGreaterThan(1000);
  });
});
