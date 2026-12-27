import { expect, type Locator, test } from "@playwright/test";
import { onReact18 } from "../react.ts";
import { itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("split-text");
testEffectPage("split-text", open, { scene: "Headline" });

/** What a piece looks like at `ms` of its own clock. */
const at = (piece: Locator, ms: number) =>
  piece.evaluate((el, time) => {
    const [animation] = el.getAnimations();
    if (!animation) throw new Error("It isn't animated");
    animation.pause();
    animation.currentTime = time;
    const { color, opacity } = getComputedStyle(el);
    return { color, opacity: Number(opacity), top: el.getBoundingClientRect().top };
  }, ms);

/** How many pieces can't be seen. */
const hidden = (root: Locator) =>
  root.evaluate(
    (el) =>
      [...el.querySelectorAll("[data-split-text-copy] span")].filter((piece) => {
        const { opacity, visibility } = getComputedStyle(piece);
        return Number(opacity) < 0.99 || visibility === "hidden";
      }).length,
  );

test("letters arrive in the first colour, cool through the second, and end in the text's own", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Slow");
  const letter = root.locator("[data-split-text-letter]").first();
  expect(await at(letter, 0)).toMatchObject({ color: "rgb(255, 0, 0)", opacity: 0.003 });
  expect(await at(letter, 10_100)).toMatchObject({ color: "rgb(255, 0, 0)" });
  expect(await at(letter, 10_176)).toMatchObject({ color: "rgb(255, 0, 0)", opacity: 1 });
  expect(await at(letter, 10_201)).toMatchObject({ color: "rgb(0, 0, 255)", opacity: 1 });
  expect(await at(letter, 10_359)).toMatchObject({ color: "rgb(0, 0, 255)", opacity: 1 });
  expect(await at(letter, 10_800)).toMatchObject({ color: "rgb(0, 128, 0)", opacity: 1 });
  // Where it is drawn, not its computed transform: a plain inline span has one, and doesn't move.
  const word = root.locator("[data-split-text-word]").first();
  const low = await at(word, 0);
  expect(low.top - (await at(word, 10_640)).top).toBeCloseTo(16, 0); // .4em of 40 px
});

test("opens from the middle of the word", { tag: "@engines" }, async ({ page }) => {
  const letters = (await open(page, "Middle")).locator("[data-split-text-letter]");
  const opacities = (ms: number) =>
    Promise.all([0, 1, 2, 3, 4].map(async (i) => (await at(letters.nth(i), ms)).opacity));
  const [first, second, middle, fourth, last] = await opacities(10_150);
  expect(middle).toBeGreaterThan(0.8);
  expect(second).toBeCloseTo(0.28, 1);
  expect(fourth).toBeCloseTo(second ?? 0, 5);
  expect([first, last]).toEqual([0.003, 0.003]);
});

test("new colours show at once, in mid-flight", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Slow");
  await page.getByRole("button", { name: "Other colours" }).click();
  const letter = root.locator("[data-split-text-letter]").first();
  expect(await at(letter, 10_100)).toMatchObject({ color: "rgb(255, 255, 0)" });
});

for (const scene of ["Headline", "Long"]) {
  test(`every letter of ${scene} has arrived within 1.3 seconds`, { tag: "@engines" }, async ({
    page,
  }) => {
    // Held from the start, because on a busy machine they could be over before they are read.
    await page.addInitScript(() => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync("*{animation-play-state:paused!important}");
      document.adoptedStyleSheets = [sheet];
    });
    const root = await open(page, scene, { hydrate: "never" });
    const ends = await root.evaluate((el) =>
      el
        .getAnimations({ subtree: true })
        .map((animation) => Number(animation.effect?.getComputedTiming().endTime)),
    );
    expect(ends.length).toBeGreaterThan(0);
    // The gap is rounded to a tenth of a millisecond, and a long text has hundreds.
    expect(Math.max(...ends)).toBeLessThanOrEqual(1320);
  });
}

test("shows every letter without script", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Headline", { hydrate: "never" });
  await page.waitForTimeout(2000);
  expect(await hidden(root)).toBe(0);
});

test("is finished from the start under reduced motion", { tag: "@engines" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const root = await open(page, "Slow", { hydrate: "never" });
  expect(await hidden(root)).toBe(0);
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });

  test("keeps to the system's colours when they are forced", { tag: "@engines" }, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "it has no forced colours");
    const root = await open(page, "Slow");
    const text = await root.evaluate((el) => getComputedStyle(el.parentElement ?? el).color);
    const { color, opacity } = await at(root.locator("[data-split-text-letter]").first(), 10_100);
    expect(color).toBe(text);
    expect(opacity).toBeLessThan(1);
  });
});

test("moves nothing beside it, and no letter sideways", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Slow");
  const places = () =>
    page.evaluate(() => ({
      after: document.querySelector("[data-testid=after]")?.getBoundingClientRect().top,
      letters: [...document.querySelectorAll("[data-split-text-letter]")].map(
        (letter) => letter.getBoundingClientRect().left,
      ),
    }));
  const start = await places();
  expect(start.letters).toHaveLength(14);
  await root.evaluate((el) => {
    for (const animation of el.getAnimations({ subtree: true })) animation.finish();
  });
  await expect(root).toHaveAttribute("data-reveal", "done");
  expect(await places()).toEqual(start);
});

for (const dir of ["ltr", "rtl"] as const) {
  for (const width of [1280, 320]) {
    test(`puts every word where plain text has it, ${dir} at ${width} px`, {
      tag: "@engines",
    }, async ({ page, browserName }) => {
      await page.setViewportSize({ width, height: 900 });
      // Without motion and script, because a reveal below the fold would be held.
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, "Beside", { dir, hydrate: "never" });
      const words = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("[data-as]")].map((line) => {
          const text = line.querySelector("[data-split-text-copy]") ?? line;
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
      for (const { text, as, found } of words) {
        // WebKit drops the kerning between letters that are elements of their own.
        if (as === "plain" || (as === "letter" && browserName === "webkit")) continue;
        const plain = words.find((each) => each.text === text && each.as === "plain")?.found ?? [];
        expect(found.length, `${text} by ${as}`).toBe(plain.length);
        found.forEach(({ x, y }, i) => {
          // Some fonts bring a letter nearer to a space as well, by up to two pixels.
          expect(
            Math.abs(x - (plain[i]?.x ?? 1e4)),
            `${text} by ${as}, word ${i}, across`,
          ).toBeLessThan(2.5);
          expect(
            Math.abs(y - (plain[i]?.y ?? 1e4)),
            `${text} by ${as}, word ${i}, down`,
          ).toBeLessThan(1.5);
        });
      }
    });
  }
}

test("is selected once, with its words whole", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Headline");
  await expect(root).toHaveAttribute("data-reveal", "done");
  // Engines differ about a space at the end.
  const selected = () => page.evaluate(() => String(getSelection()).trim());
  await page.evaluate(() => {
    const heading = document.querySelector("h1");
    if (heading) getSelection()?.selectAllChildren(heading);
  });
  expect(await selected()).toBe("Light that moves only while you can see it");
  await root.locator("[data-split-text-word]").filter({ hasText: "moves" }).dblclick();
  expect(await selected()).toBe("moves");
});

test("breaks a word that is wider than the screen, and keeps a link's line", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Narrow");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const lines = await page
    .getByRole("link")
    .locator("[data-split-text-word]")
    .evaluateAll((all) => all.map((word) => getComputedStyle(word).textDecorationLine));
  expect(lines).toEqual(["underline", "underline", "underline"]);
});

test("draws the caller's line, on the text itself or on the link around it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Lines");
  const lines = (id: string) =>
    page
      .getByTestId(id)
      .locator("[data-split-text-word]")
      .evaluateAll((all) => all.map((word) => getComputedStyle(word).textDecorationLine));
  const thrice = (line: string) => [line, line, line];
  expect(await lines("class")).toEqual(thrice("underline"));
  expect(await lines("layered")).toEqual(thrice("line-through"));
  expect(await lines("link")).toEqual(thrice("underline"));
  expect(await lines("deleted")).toEqual(thrice("line-through"));
  expect(await lines("parent")).toEqual(thrice("underline"));
  const word = page.getByTestId("parent").locator("[data-split-text-word]").first();
  expect(
    await word.evaluate((el) => {
      const { textDecorationColor, textDecorationStyle, textDecorationThickness } =
        getComputedStyle(el);
      return [textDecorationColor, textDecorationStyle, textDecorationThickness];
    }),
  ).toEqual(["rgb(255, 0, 0)", "wavy", "3px"]);
});

test("leaves the page's own layers in their order when it is mounted later", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Later");
  const colours = () =>
    page.evaluate(() =>
      [document.body, document.querySelector("main")].map(
        (el) => el && getComputedStyle(el).backgroundColor,
      ),
    );
  const own = ["rgb(255, 240, 200)", "rgb(200, 0, 0)"];
  expect(await colours()).toEqual(own);
  await page.getByRole("button", { name: "Show it" }).click();
  const word = page.locator("[data-split-text-word]").first();
  await expect(word).toHaveCSS("text-decoration-line", "underline");
  // React 19 puts our CSS in front of the app's, so the layers that it names come first. React 18 leaves it
  // where the words are, behind the app's.
  if (!onReact18) {
    expect(await page.evaluate(() => document.head.querySelector("style")?.dataset.href)).toBe(
      "glowyx-split-text",
    );
  }
  expect(await colours()).toEqual(own);
});

test("a link's line comes with its words, under the spaces too", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Lines");
  const gaps = page.getByTestId("parent").locator("[data-split-text-gap]");
  await expect(gaps).toHaveCount(2);
  for (const gap of await gaps.all()) {
    expect((await at(gap, 0)).opacity).toBe(0.003);
    // It waits as long as the letter after it, and shows with it.
    const [own, next] = await gap.evaluate((el) =>
      [el, el.nextElementSibling?.querySelector("[data-split-text-letter]")].map((piece) => {
        const timing = piece?.getAnimations()[0]?.effect?.getComputedTiming();
        return { delay: Number(timing?.delay), duration: Number(timing?.duration) };
      }),
    );
    expect(own?.delay).toBeGreaterThan(10_000);
    expect(own?.delay).toBe(next?.delay);
    expect(own?.duration).toBeCloseTo(Number(next?.duration) * 0.22, 3);
    expect((await at(gap, Number(own?.delay) + Number(own?.duration) - 1)).opacity).toBeGreaterThan(
      0.98,
    );
    expect((await at(gap, Number(own?.delay) + Number(own?.duration))).opacity).toBe(1);
  }
});

test("the copy for screen readers doesn't make the page taller from inside a panel", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Panel");
  const [content, view] = await page.evaluate(() => [
    document.documentElement.scrollHeight,
    innerHeight,
  ]);
  expect(content).toBe(view);
});
