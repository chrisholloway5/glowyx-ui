import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage, picture, testEffectPage } from "./page.js";

const { open } = itemPage("count-up");
testEffectPage("count-up", open, { scene: "Big" });

const running = (root: Locator) =>
  root.evaluate(
    (el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length,
  );

/** What somebody gets who selects a line and copies it. */
const copied = (line: Locator) =>
  line.evaluate((el) => {
    getSelection()?.selectAllChildren(el);
    return String(getSelection()).replace(/\s+/g, " ").trim();
  });

/** Notes where these elements are in every frame, from the first one on. Call it before `open`. */
const watch = (page: Page, selector: string) =>
  page.addInitScript((selector) => {
    const places = new Set<string>();
    Object.assign(window, { places });
    const look = () => {
      if (document.readyState !== "loading") {
        const boxes = [...document.querySelectorAll(selector)].map((el) => {
          const { x, y, width, height } = el.getBoundingClientRect();
          return [x, y, width, height];
        });
        places.add(JSON.stringify(boxes));
      }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, selector);

/** In how many different places they have been. */
const places = (page: Page) =>
  page.evaluate(() => (window as unknown as { places: Set<string> }).places.size);

/** How far each character of an element is from the right edge of its paragraph. */
const characters = (page: Page, selector: string) =>
  page.locator(selector).evaluate((line) => {
    const right = line.closest("p")?.getBoundingClientRect().right ?? Number.NaN;
    const texts = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    const found: number[] = [];
    while (texts.nextNode()) {
      const { length } = texts.currentNode as Text;
      for (let i = 0; i < length; i++) {
        const range = document.createRange();
        range.setStart(texts.currentNode, i);
        range.setEnd(texts.currentNode, i + 1);
        found.push(right - range.getBoundingClientRect().right);
      }
    }
    return found;
  });

/** Expects an effect's characters where plain text has them, within 2 px. */
async function expectPlainOrder(page: Page, selector: string): Promise<void> {
  const [ours, plain] = [await characters(page, selector), await characters(page, "[data-plain]")];
  expect(ours).toHaveLength(plain.length);
  ours.forEach((place, i) => {
    expect(Math.abs(place - (plain[i] ?? Number.NaN)), `character ${i}`).toBeLessThanOrEqual(2);
  });
}

/** When the page first showed something, and when it showed its largest text, in ms. */
const paints = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ first: number; largest: number }>((resolve) => {
        new PerformanceObserver((list) =>
          resolve({
            first: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0,
            largest: list.getEntries().at(-1)?.startTime ?? Number.NaN,
          }),
        ).observe({ type: "largest-contentful-paint", buffered: true });
      }),
  );

/** The row each reel stands on, and the glyphs each place shows, at each moment. */
const look = (root: Locator, moments: readonly number[]) =>
  root.evaluate((el, moments) => {
    (el as HTMLElement).style.display = "none";
    el.getBoundingClientRect();
    (el as HTMLElement).style.display = "";
    const all = el.getAnimations({ subtree: true });
    for (const animation of all) animation.pause();
    const rows = Number(getComputedStyle(el).getPropertyValue("--glowyx-count-up-rows"));
    const cells = [...el.querySelectorAll<HTMLElement>("[data-count-up-cell]")];
    return moments.map((at) => {
      for (const animation of all) animation.currentTime = at * 1000;
      return cells.map((cell) => {
        const reel = cell.querySelector("[data-count-up-reel]") as HTMLElement;
        const strip = getComputedStyle(reel, "::before");
        const row = (-new DOMMatrix(strip.transform).m42 * rows) / Number.parseFloat(strip.height);
        const lit = getComputedStyle(reel).visibility === "visible";
        const waits = getComputedStyle(cell, "::after").visibility === "visible";
        const hidden = / 0\.00\d*\)$/.test(getComputedStyle(cell).color);
        const glyphs = [
          lit ? (reel.dataset.reel ?? "").split("\n")[Math.round(row)] : "",
          waits ? cell.dataset.unlit : "",
          hidden ? "" : cell.firstChild?.textContent,
        ];
        return { row, shown: [...new Set(glyphs.filter(Boolean))].join(" and ") };
      });
    });
  }, moments);

test("at any refresh rate, every place shows one whole glyph, and the number only grows", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Big", { hydrate: "never" });
  const moments = [60, 90, 120, 144]
    .flatMap((rate) => Array.from({ length: Math.ceil(2.2 * rate) }, (_, i) => i / rate))
    .sort((a, b) => a - b);
  let last = 0;
  // One list for thousands of readings: an expect for each would take most of a minute.
  const problems: string[] = [];
  for (const [i, places] of (await look(root, moments)).entries()) {
    const shown = places.map((place) => place.shown).join("");
    const row = Math.round(places[0]?.row ?? Number.NaN);
    const whole =
      places.every((place) => Math.abs(place.row - row) < 0.01) &&
      places.every((place) => /^[\d,.]$/.test(place.shown));
    const number = Number(shown.replace(",", ""));
    if (!whole || !(number >= last)) problems.push(`${moments[i]} s, row ${row}: ${shown}`);
    last = number;
  }
  expect(problems).toEqual([]);
  expect(last).toBe(12480);
});

test("the frames people get show whole rows, in order", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "only Chromium hands out its frames");
  await page.setViewportSize({ width: 640, height: 80 });
  const root = await open(page, "Big", { hydrate: "never" });
  const rows: string[] = [];
  for (let row = 0; row <= 46; row++) {
    await look(root, [(row + 0.5) * 0.033]);
    rows.push((await page.screenshot({ animations: "allow" })).toString("base64"));
  }
  const client = await page.context().newCDPSession(page);
  const taken: { data: string; at: number }[] = [];
  client.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    taken.push({ data, at: metadata.timestamp ?? 0 });
    void client.send("Page.screencastFrameAck", { sessionId });
  });
  await open(page, "Visitor", { hydrate: "never" });
  await client.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });
  await open(page, "Big", { hydrate: "never" });
  await page.waitForTimeout(2400);
  await client.send("Page.stopScreencast");
  // A busy machine sends them out of order.
  const frames = taken.sort((a, b) => a.at - b.at).map(({ data }) => data);
  // Which row each frame looks like, and in how many pixels it differs from that row. The step
  // of 100 lets a digit cool from cobalt to ink, and sees a glyph that isn't there.
  const found = await page.evaluate(
    async ({ rows, frames }) => {
      const read = async (png: string) => {
        const image = new Image();
        image.src = `data:image/png;base64,${png}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("No 2D context");
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, image.width, image.height).data;
      };
      const pictures = await Promise.all(rows.map(read));
      const best: { row: number; off: number }[] = [];
      for (const frame of frames) {
        const data = await read(frame);
        const offs = pictures.map((picture) => {
          let off = 0;
          for (let i = 1; i < data.length; i += 4) {
            if (Math.abs((data[i] ?? 0) - (picture[i] ?? 0)) > 100) off++;
          }
          return off;
        });
        const off = Math.min(...offs);
        best.push({ row: offs.indexOf(off), off });
      }
      return best;
    },
    { rows, frames },
  );
  // The first frames may still show the page before. The count begins with the rows of its start.
  const start = found.findIndex(({ row, off }) => row < 5 && off < 10);
  expect(start, "a frame of the start").toBeGreaterThanOrEqual(0);
  const count = found.slice(start);
  expect(count.length).toBeGreaterThan(20);
  count.forEach(({ row, off }, i) => {
    expect(off, `frame ${i}`).toBeLessThan(10);
    expect(row, `frame ${i}`).toBeGreaterThanOrEqual(count[i - 1]?.row ?? 0);
  });
});

/** What the page notes of a count in every frame. */
interface Frame {
  text: string;
  /** Where each reel is in its time, in ms. */
  clocks: number[];
}

/**
 * Opens a scene that React takes over when the first language has been seen: this far into the count,
 * or after its end. Not after a time, which a slow machine could spend before the first frame.
 */
async function switchLanguage(page: Page, scene: string, when: number | "ended") {
  await page.addInitScript((when) => {
    const frames: Frame[] = [];
    Object.assign(window, { frames });
    let loaded = false;
    const look = () => {
      const all = document.getAnimations() as CSSAnimation[];
      const reels = all.filter((a) => a.animationName === "glowyx-count-up-reel");
      const copy = document.querySelector("[data-glowyx-count-up] [aria-hidden]");
      if (copy) {
        // A reel holds its last row once it has ended. One that joins the others then has the clock of now, while
        // theirs have stopped: React 18 leaves both there for a frame, and React 19 has taken them away by then.
        const clocks = reels.map((reel) =>
          Math.min(Number(reel.currentTime), Number(reel.effect?.getComputedTiming().endTime)),
        );
        frames.push({ text: (copy.textContent ?? "").replace(/\s/g, " "), clocks });
        const cooling = all.some((a) => a.animationName === "glowyx-count-up-ink");
        const now = when === "ended" ? clocks.length > 0 && !cooling : (clocks[0] ?? 0) > when;
        if (now && !loaded) {
          loaded = true;
          const script = document.createElement("script");
          script.src = `${location.href}.js`;
          document.body.append(script);
        }
      }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, when);
  const root = await open(page, scene, { hydrate: "never" });
  await expect(root).toHaveAttribute("data-reveal", "done");
  const frames = await page.evaluate(() => (window as unknown as { frames: Frame[] }).frames);
  const texts = [...new Set(frames.map(({ text }) => text))];
  const clocks = frames.map((frame) => frame.clocks).filter(({ length }) => length > 0);
  return { texts, clocks };
}

for (const { locale, scene, first, second } of [
  { locale: "de-DE", scene: "Visitor", first: "$12,480.50", second: "12.480,50 $" },
  { locale: "en-IN", scene: "Lakh", first: "148,000", second: "1,48,000" },
  { locale: "ja-JP", scene: "Compact", first: "1.2M", second: "124万" },
]) {
  test.describe(`for a visitor with ${locale}`, () => {
    test.use({ locale });

    for (const when of [300, "ended"] as const) {
      const moment = when === "ended" ? "after the count" : "in mid-count";
      test(`switches the language ${moment}, and doesn't start again`, { tag: "@engines" }, async ({
        page,
      }) => {
        const { texts, clocks } = await switchLanguage(page, scene, when);
        expect(texts).toEqual([first, second]);
        expect(clocks.length).toBeGreaterThan(5);
        // In step, but for the last digits of a start time, which Firefox rounds.
        const apart = clocks.filter((reels) => Math.max(...reels) - Math.min(...reels) > 1);
        expect(apart).toEqual([]);
        const run = clocks.map((reels) => reels[0] ?? Number.NaN);
        expect(run).toEqual([...run].sort((a, b) => a - b));
      });
    }
  });
}

test("the server and the browser count the largest number in the same rows", {
  tag: "@engines",
}, async ({ page }) => {
  // A row that differs is a hydration warning, which fails any test here.
  const root = await open(page, "Largest");
  await expect(root.locator("[aria-hidden]")).toHaveText("9,007,199,254,740,991");
});

test("a digit doesn't move sideways when its reel gives way to the text", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Spaced", { hydrate: "never" });
  const box = await root.boundingBox();
  if (!box) throw new Error("The number has no box");
  const clip = { x: box.x - 8, y: box.y - 8, width: box.width + 16, height: box.height + 16 };
  /** The middle of the ink, at this moment of the count. */
  const middle = async (ms: number) => {
    await root.evaluate(async (el, ms) => {
      (el as HTMLElement).style.display = "none";
      el.getBoundingClientRect();
      (el as HTMLElement).style.display = "";
      const all = el.getAnimations({ subtree: true });
      for (const animation of all) {
        animation.pause();
        animation.currentTime = ms;
      }
      await Promise.all(all.map((animation) => animation.ready));
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }, ms);
    const { width, height, at } = await picture(page, clip);
    let [ink, sum] = [0, 0];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const dark = 255 - (at(x, y)[1] ?? 255);
        if (dark < 8) continue;
        ink += dark;
        sum += dark * x;
      }
    }
    expect(ink).toBeGreaterThan(0);
    return sum / ink;
  };
  const settle = Number(
    await root
      .locator("[data-count-up-cell]")
      .evaluate((cell) => (cell as HTMLElement).style.getPropertyValue("--glowyx-count-up-settle")),
  );
  // The reel has reached the final glyph, and the text is hidden for .06 ms more. Then the text alone.
  const [reel, text] = [await middle(settle * 33 + 0.03), await middle(5000)];
  expect(Math.abs(text - reel)).toBeLessThan(0.75);
});

test("a new value goes on from the number on screen, up and down", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Changing");
  for (let i = 0; i < 5; i++) {
    const { shown, first } = await root.evaluate(async (el) => {
      /** The number in one row of the count, or in the row it stands on. */
      const number = (asked?: number) => {
        const rows = Number(getComputedStyle(el).getPropertyValue("--glowyx-count-up-rows"));
        // A place that never changes has no reel.
        const digits = el.querySelectorAll<HTMLElement>("[aria-hidden] > [dir=ltr] > span");
        const glyphs = [...digits].map((place) => {
          const reel = place.querySelector<HTMLElement>("[data-count-up-reel]");
          if (!reel) return place.textContent;
          const strip = getComputedStyle(reel, "::before");
          const y = -new DOMMatrix(strip.transform).m42;
          const row = asked ?? Math.round((y * rows) / Number.parseFloat(strip.height));
          if (row > Number(place.style.getPropertyValue("--glowyx-count-up-settle"))) {
            return place.firstChild?.textContent;
          }
          return (reel.dataset.reel ?? "").split("\n")[row] || "0";
        });
        return Number(glyphs.join("").replace(/\D/g, ""));
      };
      const all = () => el.getAnimations({ subtree: true }) as CSSAnimation[];
      const clock = () =>
        Number(all().find((a) => a.animationName === "glowyx-count-up-reel")?.currentTime);
      while (!(clock() > 300)) await new Promise(requestAnimationFrame);
      // The old count stops here, so a slow machine doesn't move it on before React answers.
      for (const animation of all()) animation.pause();
      await Promise.all(all().map((animation) => animation.ready));
      const old = el.querySelector("[aria-hidden]");
      const shown = number();
      document.querySelector("button")?.click();
      while (el.querySelector("[aria-hidden]") === old) await new Promise(requestAnimationFrame);
      return { shown, first: number(0) };
    });
    expect(shown, `change ${i}`).toBeGreaterThan(0);
    expect(first, `change ${i}`).toBe(shown);
  }
});

test("nothing beside it moves, and it is copied once", { tag: "@engines" }, async ({ page }) => {
  await watch(page, "[data-beside], [data-glowyx-count-up]");
  const root = await open(page, "Big", { hydrate: 300 });
  await expect(root).toHaveAttribute("data-reveal", "done");
  expect(await places(page)).toBe(1);
  expect(await copied(page.locator("h1"))).toBe("$12,480.00 this month");
});

test("waits below the fold, counts when it is seen, and again with replay", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Below");
  await expect(root).toHaveAttribute("data-reveal", "armed");
  expect(await running(root)).toBe(0);
  // Noted in the page: "playing" lasts about a second, which a slow machine could miss.
  const states = await root.evaluateHandle((el) => {
    const states: (string | null)[] = [];
    new MutationObserver(() => states.push(el.getAttribute("data-reveal"))).observe(el, {
      attributeFilter: ["data-reveal"],
    });
    return states;
  });
  await root.scrollIntoViewIfNeeded();
  await expect(root).toHaveAttribute("data-reveal", "done");
  await page.evaluate(() => scrollTo(0, 0));
  await expect(root).toHaveAttribute("data-reveal", "armed");
  await root.scrollIntoViewIfNeeded();
  await expect(root).toHaveAttribute("data-reveal", "done");
  expect(await states.jsonValue()).toEqual(["playing", "done", "armed", "playing", "done"]);
});

/** Expects the final number and nothing over it. */
async function expectPlain(root: Locator): Promise<void> {
  expect(await running(root)).toBe(0);
  const shown = await root.evaluate((el) =>
    [...el.querySelectorAll("[data-count-up-cell]")].map((cell) => ({
      faint: / 0\.00\d*\)$/.test(getComputedStyle(cell).color),
      over: [
        getComputedStyle(cell.querySelector("[data-count-up-reel]") as Element).visibility,
        getComputedStyle(cell, "::after").visibility,
      ].includes("visible"),
    })),
  );
  expect(shown).toHaveLength(9);
  for (const place of shown) expect(place).toEqual({ faint: false, over: false });
}

test("the number is simply there under reduced motion and in print", { tag: "@engines" }, async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expectPlain(await open(page, "Big"));
  await page.emulateMedia({ reducedMotion: "no-preference", media: "print" });
  await expectPlain(await open(page, "Big"));
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "WebKit has no forced colours");

  test("the number is simply there", { tag: "@engines" }, async ({ page }) => {
    await expectPlain(await open(page, "Big"));
  });
});

test("Arabic digits, sign and currency stand where the language puts them", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Arabic", { hydrate: "never" });
  await expectPlainOrder(page, "[data-glowyx-count-up] [aria-hidden]");
});

test("large type at a phone's margin makes no sideways scroll", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Edge");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("at 140 px, no step changes enough of the screen to count as a flash", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "the same glyphs in every engine");
  await page.setViewportSize({ width: 960, height: 300 });
  const root = await open(page, "Large", { hydrate: "never" });
  const shots: string[] = [];
  for (let row = 0; row <= 46; row++) {
    await look(root, [(row + 0.5) * 0.033]);
    shots.push((await page.screenshot({ animations: "allow" })).toString("base64"));
  }
  // Pixels that change by a tenth of full brightness, with the darker one below .8 (WCAG 2.3.1).
  const most = await page.evaluate(async (shots) => {
    const linear = (value = 0) =>
      value <= 10 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4;
    let before: number[] = [];
    let most = 0;
    for (const png of shots) {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("No 2D context");
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, image.width, image.height);
      const light: number[] = [];
      for (let i = 0; i < data.length; i += 4) {
        light.push(
          0.2126 * linear(data[i]) + 0.7152 * linear(data[i + 1]) + 0.0722 * linear(data[i + 2]),
        );
      }
      const changed = before.filter((was, i) => {
        const now = light[i] ?? 0;
        return Math.abs(now - was) >= 0.1 && Math.min(now, was) < 0.8;
      });
      most = Math.max(most, changed.length);
      before = light;
    }
    return most;
  }, shots);
  expect(most).toBeGreaterThan(5000);
  expect(most).toBeLessThan(21_824);
});

test("counts as painted from the start, though its digits still wait", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit doesn't count text this faint");
  const root = await open(page, "Large", { hydrate: "never" });
  await expect.poll(() => running(root)).toBe(0);
  const { first, largest } = await paints(page);
  expect(largest).toBeLessThanOrEqual(first + 50);
});
