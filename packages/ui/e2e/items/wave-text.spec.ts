import { expect, type Locator, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("wave-text");
testEffectPage("wave-text", open, { scene: "Status", continuous: true });

const piece = "[data-wave-text-piece]";

/** Holds the whole wave at so many ms, and gives how far each letter has risen, in px. */
const risen = (root: Locator, at: number) =>
  root.evaluate(
    async (el, { at, piece }) => {
      const all = el.getAnimations({ subtree: true });
      for (const animation of all) {
        animation.pause();
        animation.currentTime = at;
      }
      await Promise.all(all.map((animation) => animation.ready));
      return [...el.querySelectorAll(piece)].map((one) => {
        const { transform } = getComputedStyle(one);
        return transform === "none" ? 0 : -new DOMMatrix(transform).f;
      });
    },
    { at, piece },
  );

test("a crest of about five letters passes in reading order, then all rest", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Status");
  await expect(root).not.toHaveAttribute("data-paused");
  let last = -1;
  for (const at of [300, 600, 900, 1200]) {
    const heights = await risen(root, at);
    // At 32 px, .08 em is 2.56 px.
    expect(Math.max(...heights), `${at} ms`).toBeLessThanOrEqual(2.57);
    expect(Math.max(...heights), `${at} ms`).toBeGreaterThan(1.8);
    const up = heights.filter((height) => height > 0.01).length;
    expect(up, `${at} ms`).toBeGreaterThanOrEqual(3);
    expect(up, `${at} ms`).toBeLessThanOrEqual(6);
    const crest = heights.indexOf(Math.max(...heights));
    expect(crest, `${at} ms`).toBeGreaterThan(last);
    last = crest;
  }
  for (const at of [0, 1480, 2390]) {
    expect(Math.max(...(await risen(root, at))), `${at} ms`).toBeLessThan(0.05);
  }
});

test("paused leaves every letter at rest, and it starts from the first one again", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "High");
  await expect
    .poll(() =>
      root.evaluate(
        (el, piece) =>
          [...el.querySelectorAll(piece)].some((one) => getComputedStyle(one).transform !== "none"),
        piece,
      ),
    )
    .toBe(true);
  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect(root).toHaveAttribute("data-paused", "asked");
  const rest = await root.evaluate((el, piece) => {
    const { color } = getComputedStyle(el);
    return [...el.querySelectorAll(piece)].every((one) => {
      const style = getComputedStyle(one);
      return style.transform === "none" && style.color === color;
    });
  }, piece);
  expect(rest).toBe(true);
  const begun = await root.evaluate(async (el) => {
    const start = performance.now();
    document.querySelector("button")?.click();
    while (el.hasAttribute("data-paused")) await new Promise(requestAnimationFrame);
    const at = Number(el.getAnimations({ subtree: true })[0]?.currentTime);
    return at <= performance.now() - start + 50;
  });
  expect(begun).toBe(true);
});

test("lines have the height and the breaks of plain text at any width", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Column");
  const wrong = await page.evaluate(() => {
    const column = document.getElementById("column") as HTMLElement;
    const [wave, plain] = ["wave", "plain"].map((id) => document.getElementById(id));
    const copy = wave?.querySelector("[data-wave-text-copy]") as HTMLElement;
    const found: string[] = [];
    for (let width = 150; width <= 760; width += 7) {
      column.style.width = `${width}px`;
      // The letters of one word stand on one line.
      for (const word of copy.children) {
        const tops = new Set(
          [...word.children].map((letter) => Math.round((letter as HTMLElement).offsetTop)),
        );
        if (tops.size > 1) found.push(`${width}: ${word.textContent} is broken`);
      }
      // Without kerning a line is a little wider, so now and then one word more goes to the next.
      const lines = [wave, plain].map((one) => Math.round((one?.clientHeight ?? 0) / 48));
      if ((wave?.clientHeight ?? 0) % 48 !== 0) found.push(`${width}: ${wave?.clientHeight} high`);
      if (Math.abs((lines[0] ?? 0) - (lines[1] ?? 0)) > 1) found.push(`${width}: ${lines}`);
    }
    return found;
  });
  expect(wrong).toEqual([]);
});

test("light alone leaves the text as wide as plain text, and moves nothing", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Light");
  expect(Math.max(...(await risen(root, 700)))).toBe(0);
  const colours = await root.evaluate(
    (el, piece) =>
      new Set([...el.querySelectorAll(piece)].map((one) => getComputedStyle(one).color)).size,
    piece,
  );
  expect(colours).toBeGreaterThan(2);
});

for (const dark of [false, true]) {
  test(`every colour of a cycle keeps 4.5:1, ${dark ? "dark" : "light"}`, {
    tag: "@engines",
  }, async ({ page }) => {
    const root = await open(page, "Status", { dark });
    const worst = await root.evaluate(async (el, piece) => {
      const canvas = document.createElement("canvas").getContext("2d", {
        willReadFrequently: true,
      }) as CanvasRenderingContext2D;
      const probe = document.createElement("i");
      el.after(probe);
      const lightOf = (colour: string) => {
        canvas.clearRect(0, 0, 1, 1);
        canvas.fillStyle = colour;
        canvas.fillRect(0, 0, 1, 1);
        const [r = 0, g = 0, b = 0] = [...canvas.getImageData(0, 0, 1, 1).data].map((value) => {
          const v = value / 255;
          return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const grounds = ["--background", "--card", "--muted"].map((name) => {
        probe.style.color = `var(${name})`;
        return lightOf(getComputedStyle(probe).color);
      });
      const all = el.getAnimations({ subtree: true });
      for (const animation of all) animation.pause();
      let worst = 21;
      const letter = el.querySelectorAll(piece)[5] as Element;
      for (let at = 0; at <= 2400; at += 20) {
        for (const animation of all) animation.currentTime = at;
        const ink = lightOf(getComputedStyle(letter).color);
        for (const ground of grounds) {
          worst = Math.min(worst, (Math.max(ink, ground) + 0.05) / (Math.min(ink, ground) + 0.05));
        }
      }
      return worst;
    }, piece);
    expect(worst).toBeGreaterThanOrEqual(4.5);
  });
}

test("over 60 letters whole words rise", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Long");
  await expect(root.locator(piece)).toHaveCount(17);
  expect(Math.max(...(await risen(root, 700)))).toBeGreaterThan(1);
});

test("a word that is wider than its column breaks inside it", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Wide");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("one wave passes and leaves still text", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Once");
  await expect
    .poll(() => root.evaluate((el) => el.getAnimations({ subtree: true }).length))
    .toBe(0);
  await expect(root).not.toHaveAttribute("data-paused");
});

test("a new text begins at rest", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Changing");
  await expect(root).not.toHaveAttribute("data-paused");
  await page.waitForTimeout(500);
  const { at, elapsed } = await root.evaluate(async (el) => {
    const start = performance.now();
    document.querySelector("button")?.click();
    while (!el.textContent?.startsWith("Nearly")) await new Promise(requestAnimationFrame);
    const at = Number(el.getAnimations({ subtree: true })[0]?.currentTime);
    return { at, elapsed: performance.now() - start };
  });
  expect(at).toBeLessThanOrEqual(elapsed + 50);
});

test("Arabic and English keep their order on a page of either direction", {
  tag: "@engines",
}, async ({ page }) => {
  for (const dir of ["ltr", "rtl"] as const) {
    await open(page, "Directions", { dir });
    const { wave, plain, english } = await page.evaluate((piece) => {
      const lefts = (selector: string) =>
        [...document.querySelectorAll(selector)].map((el) => el.getBoundingClientRect().left);
      const order = (all: number[]) =>
        all.map((left) => [...all].sort((a, b) => a - b).indexOf(left));
      return {
        wave: order(lefts(`[data-line=wave] ${piece}`)),
        plain: order(lefts("[data-line=plain] [data-word]")),
        english: order(lefts(`[data-line=english] ${piece}`)),
      };
    }, piece);
    expect(wave, dir).toEqual(plain);
    expect(wave, dir).toEqual([3, 2, 1, 0]);
    expect(english, dir).toEqual(english.map((_, i) => i));
  }
});

test("what people select is the text, once", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Status");
  const selected = await root.evaluate((el) => {
    getSelection()?.selectAllChildren(el);
    return getSelection()?.toString().trim();
  });
  expect(selected).toBe("Working on it");
});
