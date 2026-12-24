import { expect, type Locator, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("blur-text");
testEffectPage("blur-text", open, { scene: "Line" });

/** What a piece looks like at `ms` of its own clock. */
const at = (piece: Locator, ms: number) =>
  piece.evaluate((el, time) => {
    const [animation] = el.getAnimations();
    if (!animation) throw new Error("It isn't animated");
    animation.pause();
    animation.currentTime = time;
    const { color, filter, opacity, textShadow } = getComputedStyle(el);
    return { color, filter, opacity: Number(opacity), textShadow };
  }, ms);

/** The words that aren't sharp and whole. */
const unfinished = (root: Locator) =>
  root.evaluate((el) =>
    [...el.querySelectorAll("[data-blur-text-word]")].flatMap((word) => {
      const { filter, opacity, textShadow, visibility } = getComputedStyle(word);
      const done =
        filter === "none" && opacity === "1" && textShadow === "none" && visibility === "visible";
      return done
        ? []
        : [`${word.textContent}: ${filter}, ${opacity}, ${textShadow}, ${visibility}`];
    }),
  );

/** Hides the root and shows it again, as a tab panel does: that starts every animation in the styles again. */
const reshow = (root: Locator) =>
  root.evaluate((el) => {
    el.style.display = "none";
    el.getBoundingClientRect();
    el.style.display = "";
    // In the same task, so that none has ended: getAnimations() leaves those out.
    return el.getAnimations({ subtree: true }).map((animation) => {
      const { delay, endTime } = animation.effect?.getComputedTiming() ?? {};
      return { delay: Number(delay), end: Number(endTime) };
    });
  });

test("a word comes into focus as its two lights meet", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Slow");
  const word = root.locator("[data-blur-text-word]").first();
  const soft = await at(word, 0);
  // .1em of 40 px, and a light three times as far to each side.
  expect(soft).toMatchObject({ filter: "blur(4px)", opacity: 0.003 });
  expect(soft.textShadow).toMatch(
    /^rgb\(255, 0, 0\) -12px 0px 0px, rgb\(0, 0, 255\) 12px 0px 0px$/,
  );
  expect(soft.color).toMatch(/\/ 0\.04\)$/);
  expect((await at(word, 10_280)).opacity).toBe(1);
  expect(await at(word, 10_800)).toEqual({
    color: "rgb(0, 128, 0)",
    filter: "none",
    opacity: 1,
    textShadow: "none",
  });
});

test("comes in at once with stagger 0, and unblurred with softness 0", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Slow", { hydrate: "never" });
  const roots = page.locator("[data-glowyx-blur-text]");
  const starts = (await reshow(roots.nth(1))).map(({ delay }) => delay);
  expect(starts).toEqual(Array.from({ length: 9 }, () => 10_000));
  const sharp = roots.nth(2).locator("[data-blur-text-word]");
  expect((await at(sharp, 0)).filter).toBe("blur(0px)");
});

test("every word is sharp within 1.3 seconds", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Line", { hydrate: "never" });
  const found = await reshow(root);
  // Eight words, and the seven spaces between them.
  expect(found).toHaveLength(15);
  expect(Math.max(...found.map(({ end }) => end))).toBeLessThanOrEqual(1310);
});

test("waits a moment more when it is scrolled to", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Line", { hydrate: "never" });
  await root.evaluate((el) => el.setAttribute("data-reveal", "playing"));
  expect((await reshow(root))[0]?.delay).toBe(150);
});

for (const hydrate of ["never", "now"] as const) {
  test(`no blur is left after two seconds, script: ${hydrate}`, { tag: "@engines" }, async ({
    page,
  }) => {
    const root = await open(page, "Line", { hydrate });
    await page.waitForTimeout(2000);
    expect(await unfinished(root)).toEqual([]);
  });
}

test("is sharp from the start under reduced motion", { tag: "@engines" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const root = await open(page, "Slow", { hydrate: "never" });
  expect(await unfinished(root)).toEqual([]);
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test("goes from soft to sharp in the system's colour when colours are forced", {
    tag: "@engines",
  }, async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "it has no forced colours");
    const root = await open(page, "Slow");
    const word = root.locator("[data-blur-text-word]").first();
    const line = await root.evaluate((el) => getComputedStyle(el.parentElement ?? el).color);
    const soft = await at(word, 10_100);
    expect(soft).toMatchObject({ color: line, textShadow: "none" });
    expect(soft.filter).toMatch(/^blur\(/);
  });
});

for (const dir of ["ltr", "rtl"] as const) {
  for (const width of [1280, 320]) {
    test(`puts every word where plain text has it, ${dir} at ${width} px`, {
      tag: "@engines",
    }, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, "Beside", { dir, hydrate: "never" });
      const lines = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("[data-as]")].map((line) => {
          const text = line.querySelector("[data-blur-text-copy]") ?? line;
          const from = line.getBoundingClientRect();
          const found: { x: number; y: number }[] = [];
          const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
          let fresh = true;
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            [...(node.textContent ?? "")].forEach((char, i) => {
              if (!char.trim()) {
                fresh = true;
                return;
              }
              const range = document.createRange();
              range.setStart(node, i);
              range.setEnd(node, i + 1);
              const { left, top } = range.getBoundingClientRect();
              if (fresh) found.push({ x: left - from.left, y: top - from.top });
              fresh = false;
            });
          }
          return { text: line.dataset.text, as: line.dataset.as, found };
        }),
      );
      const blurred = lines.filter(({ as }) => as === "blur");
      expect(blurred).toHaveLength(6);
      for (const { text, found } of blurred) {
        const plain = lines.find((each) => each.text === text && each.as === "plain")?.found ?? [];
        expect(found.length, text).toBe(plain.length);
        found.forEach(({ x, y }, i) => {
          // Some fonts bring a letter nearer to a space as well, by up to two pixels.
          expect(Math.abs(x - (plain[i]?.x ?? 1e4)), `${text}, word ${i}, across`).toBeLessThan(
            2.5,
          );
          expect(Math.abs(y - (plain[i]?.y ?? 1e4)), `${text}, word ${i}, down`).toBeLessThan(1.5);
        });
      }
    });
  }
}

test("is held below the fold, prints whole, plays when it is seen, and stays", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Below");
  await expect(root).toHaveAttribute("data-reveal", "armed");
  expect(await unfinished(root)).toHaveLength(2);
  await page.emulateMedia({ media: "print" });
  expect(await unfinished(root)).toEqual([]);
  await page.emulateMedia({ media: "screen" });
  await root.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect(root).toHaveAttribute("data-reveal", "done");
  expect(await reshow(root)).toEqual([]);
  expect(await unfinished(root)).toEqual([]);
});
