import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { build, type Rolldown } from "vite";

/** For a spec that is content with one of the piece's examples: openPiece(page, { id, show }). */
export { openPiece } from "../pieces/page.js";

const here = import.meta.dirname;

/** An app's ordinary reset, in no layer. The body keeps no margin with either host, so that both give a scene the same room. */
const reset =
  "*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}ul,ol{list-style:none}" +
  "a{color:inherit;text-decoration:inherit}button,input{font:inherit;color:inherit}" +
  "img,svg{display:block}";

interface Built {
  /** Renders a scene in Node, as a server does. */
  html: (scene: string) => string;
  /** What the page runs to take the scene over. */
  script: string;
}

/** One module that imports a fixture's scenes, bundled whole, React's development build included. */
async function bundle(slug: string, code: string, server: boolean): Promise<string> {
  const entry = "\0entry";
  const result = await build({
    configFile: false,
    logLevel: "error",
    root: here,
    define: { "process.env.NODE_ENV": JSON.stringify("development") },
    oxc: { jsx: { runtime: "automatic" } },
    plugins: [
      {
        name: "entry",
        resolveId: (id) => (id === entry ? id : undefined),
        load: (id) =>
          id === entry
            ? `import * as scenes from ${JSON.stringify(join(here, `${slug}.fixture.tsx`))};\n${code}`
            : undefined,
      },
    ],
    ssr: { noExternal: true },
    build: {
      write: false,
      minify: false,
      ssr: server,
      rolldownOptions: {
        input: entry,
        output: { format: server ? "cjs" : "iife", codeSplitting: false },
        checks: { moduleLevelDirective: false },
      },
    },
  });
  const [output] = (Array.isArray(result) ? result : [result]) as Rolldown.RolldownOutput[];
  return output?.output[0].code ?? "";
}

async function buildScenes(slug: string): Promise<Built> {
  const server = await bundle(
    slug,
    `import { createElement, StrictMode } from "react";
import { renderToString } from "react-dom/server";
export const html = (name) => renderToString(createElement(StrictMode, null, createElement(scenes[name])));`,
    true,
  );
  const module = { exports: {} as Pick<Built, "html"> };
  new Function("module", "exports", "require", server)(
    module,
    module.exports,
    createRequire(import.meta.url),
  );
  const script = await bundle(
    slug,
    `import { createElement, StrictMode, useEffect } from "react";
import { hydrateRoot } from "react-dom/client";
const root = document.getElementById("root");
function Hydrated() {
  useEffect(() => { document.documentElement.dataset.hydrated = ""; }, []);
  return createElement(scenes[root.dataset.scene]);
}
hydrateRoot(root, createElement(StrictMode, null, createElement(Hydrated)));`,
    false,
  );
  return { html: module.exports.html, script };
}

export interface OpenOptions {
  /** When React takes over the server's HTML: at once, never, or so many ms after load. Default `"now"`. */
  hydrate?: "now" | "never" | number;
  /** `"none"`: no base styles. `"reset"`: an ordinary unlayered reset. Default `"none"`. */
  host?: "none" | "reset";
  dark?: boolean;
  dir?: "ltr" | "rtl";
}

export interface PageChecks {
  /** The scene to look at. For a continuous effect it has a button named "Pause motion". */
  scene: string;
  /** Adds the checks of `paused` and of an effect that is scrolled away. Default `false`. */
  continuous?: boolean;
  /** How long `paused` may take to bring it to rest, in ms. Default `100`. */
  settle?: number;
}

/**
 * items/<slug>.fixture.tsx, whose exported components are its scenes: rendered to HTML in Node, and
 * hydrated in the page from the built package, with styles.css and no Tailwind. Call this once at the
 * top of a spec file. It also fails every test of that file that leaves an error or a warning in the
 * console, a hydration mismatch included.
 */
export function itemPage(slug: string) {
  let built: Built;
  let styles = "";
  const errors: string[] = [];
  test.beforeAll(async () => {
    styles = readFileSync(join(here, "..", "..", "dist", "styles.css"), "utf8");
    built = await buildScenes(slug);
  });
  test.beforeEach(({ page }) => {
    errors.length = 0;
    page.on("pageerror", (error) => errors.push(String(error)));
    page.on("console", (message) => {
      if (message.type() === "error" || message.type() === "warning") errors.push(message.text());
    });
  });
  test.afterEach(() => {
    expect(errors, "errors and warnings in the console").toEqual([]);
  });

  return {
    /**
     * Opens one scene, and gives the first element in it with `data-glowyx-<slug>`. With a number for
     * `hydrate` it doesn't wait: `html[data-hydrated]` says when React has taken over.
     */
    async open(
      page: Page,
      scene: string,
      { hydrate = "now", host = "none", dark = false, dir = "ltr" }: OpenOptions = {},
    ): Promise<Locator> {
      // A real address, so that the page has a first paint of its own and init scripts run.
      const url = `http://127.0.0.1:4320/items-fixture/${slug}/${scene}`;
      const load =
        hydrate === "never"
          ? ""
          : hydrate === "now"
            ? `<script src="${url}.js"></script>`
            : `<script>setTimeout(()=>{const s=document.createElement("script");s.src="${url}.js";document.body.append(s)},${hydrate})</script>`;
      await page.route(`${url}.js`, (route) =>
        route.fulfill({ contentType: "text/javascript", body: built.script }),
      );
      await page.route(url, (route) =>
        route.fulfill({
          contentType: "text/html",
          body:
            `<!doctype html><html lang="en" dir="${dir}" class="${dark ? "dark" : ""}"><head>` +
            `<meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${scene}</title><link rel="icon" href="data:,">` +
            `<style>${styles}</style><style>body{margin:0;background:var(--background);` +
            `color:var(--foreground);font-family:Georgia,serif}${host === "reset" ? reset : ""}</style></head>` +
            `<body><div id="root" data-scene="${scene}">${built.html(scene)}</div>${load}</body></html>`,
        }),
      );
      await page.goto(url, { waitUntil: "domcontentloaded" });
      if (hydrate === "now") {
        await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
      }
      return page.locator(`[data-glowyx-${slug}]`).first();
    },
  };
}

/** The same under the name that the effects' specs use. */
export const effectPage = itemPage;

const running = (root: Locator) =>
  root.evaluate(
    (el) =>
      el.getAnimations({ subtree: true }).filter((animation) => animation.playState === "running")
        .length,
  );

/** Each animation under the root: how long a cycle takes, whether it runs, and where it is. */
export function animations(root: Locator) {
  return root.evaluate(async (el) => {
    const all = el.getAnimations({ subtree: true });
    // An animation says "paused" a frame before its clock stops.
    await Promise.all(all.map((animation) => animation.ready));
    return all.map((animation) => ({
      seconds: Number(animation.effect?.getComputedTiming().duration) / 1000,
      state: animation.playState,
      at: Number(animation.currentTime),
    }));
  });
}

export const states = async (root: Locator) =>
  (await animations(root)).map((animation) => animation.state);

/** Pauses a CSS effect a while after its start, and expects it to hold its frame and go on from there. */
export async function expectGoesOnFromPause(page: Page, root: Locator): Promise<void> {
  await expect.poll(async () => (await animations(root))[0]?.at ?? 0).toBeGreaterThan(300);
  const running = await states(root);
  expect(new Set(running)).toEqual(new Set(["running"]));

  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect.poll(() => states(root)).toEqual(running.map(() => "paused"));
  const held = await animations(root);
  expect(held[0]?.at).toBeGreaterThan(300);
  await page.waitForTimeout(500);
  expect(await animations(root)).toEqual(held);

  // Read in the frame it goes on in: a jump, back to the start or ahead, would show.
  const { elapsed, next } = await root.evaluate(async (el) => {
    const button = [...document.querySelectorAll("button")].find(
      (b) => b.textContent === "Resume motion",
    );
    const start = performance.now();
    button?.click();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return {
      next: el.getAnimations({ subtree: true }).map((a) => Number(a.currentTime)),
      elapsed: performance.now() - start,
    };
  });
  next.forEach((at, i) => {
    expect(at).toBeGreaterThanOrEqual(held[i]?.at ?? Number.NaN);
    expect(at - (held[i]?.at ?? 0)).toBeLessThan(elapsed + 100);
  });
  await expect.poll(() => states(root)).toEqual(running);
}

/** The colours of a picture of the page, by position in CSS pixels. */
export async function picture(
  page: Page,
  clip: { x: number; y: number; width: number; height: number },
) {
  const png = (await page.screenshot({ clip, scale: "css" })).toString("base64");
  const { data, width } = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d");
    context?.drawImage(image, 0, 0);
    const pixels = context?.getImageData(0, 0, image.width, image.height).data ?? [];
    return { data: [...pixels], width: image.width };
  }, png);
  return {
    width,
    height: data.length / 4 / width,
    at: (x: number, y: number) => data.slice((y * width + x) * 4, (y * width + x) * 4 + 3),
  };
}

/** Sets `paused`, waits, and expects no running animation under the root; then resizes the page and looks again. */
export async function expectPausedStill(
  page: Page,
  root: Locator,
  setPaused: () => Promise<void>,
  settle = 100,
): Promise<void> {
  await setPaused();
  await page.waitForTimeout(settle);
  expect(await running(root), "running after paused").toBe(0);
  const size = page.viewportSize() ?? { width: 1280, height: 720 };
  await page.setViewportSize({ width: Math.round(size.width * 0.7), height: size.height });
  await page.waitForTimeout(settle);
  expect(await running(root), "running after a resize while paused").toBe(0);
  await page.setViewportSize(size);
}

/** Puts every animation in the page at `seconds` of its own clock, and stops it there. */
async function freeze(page: Page, seconds: number): Promise<void> {
  await page.evaluate(async (at) => {
    const all = document.getAnimations();
    for (const animation of all) {
      animation.pause();
      animation.currentTime = at * 1000;
    }
    await Promise.all(all.map((animation) => animation.ready));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, seconds);
}

/** A colour, and where in the viewport to compare it with what is painted, in CSS pixels. */
interface Reading {
  colour: string;
  areas: { x: number; y: number; width: number; height: number }[];
}

/** For each reading, the lowest contrast between its colour and any pixel of its areas. */
async function lowest(page: Page, readings: Reading[]): Promise<number[]> {
  const png = (await page.screenshot({ scale: "css", animations: "allow" })).toString("base64");
  return page.evaluate(
    async ({ png, readings }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("No 2D context");
      const linear = Array.from({ length: 256 }, (_, value) => {
        const v = value / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
      const light = (data: Uint8ClampedArray, i: number) =>
        0.2126 * (linear[data[i] ?? 0] ?? 0) +
        0.7152 * (linear[data[i + 1] ?? 0] ?? 0) +
        0.0722 * (linear[data[i + 2] ?? 0] ?? 0);
      const inks = readings.map(({ colour }) => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = colour;
        context.fillRect(0, 0, 1, 1);
        const { data } = context.getImageData(0, 0, 1, 1);
        if (data[3] !== 255) throw new Error(`Not an opaque text colour: ${colour}`);
        return light(data, 0);
      });
      context.drawImage(image, 0, 0);
      return readings.map(({ areas }, at) => {
        const ink = inks[at] ?? 0;
        let worst = Number.POSITIVE_INFINITY;
        for (const { x, y, width, height } of areas) {
          const left = Math.max(0, Math.floor(x));
          const top = Math.max(0, Math.floor(y));
          const right = Math.min(image.width, Math.ceil(x + width));
          const bottom = Math.min(image.height, Math.ceil(y + height));
          if (right <= left || bottom <= top) throw new Error("An area is outside the viewport");
          const { data } = context.getImageData(left, top, right - left, bottom - top);
          for (let i = 0; i < data.length; i += 4) {
            const here = light(data, i);
            worst = Math.min(worst, (Math.max(here, ink) + 0.05) / (Math.min(here, ink) + 0.05));
          }
        }
        return worst;
      });
    },
    { png, readings },
  );
}

/**
 * Runs `act` while no word in the page can be seen. Without transitions: a colour's own would start,
 * and `freeze` would hold it with the words still there.
 */
async function withWordsHidden<T>(page: Page, act: () => Promise<T>): Promise<T> {
  const still = "*{transition:none!important}";
  const style = await page.addStyleTag({
    content: `${still}*{color:transparent!important;-webkit-text-fill-color:transparent!important;caret-color:transparent!important;text-decoration-color:transparent!important}`,
  });
  const found = await act();
  await style.evaluate((el, still) => {
    // The colours come back at once too, or the next call would read them on their way.
    el.textContent = still;
    document.body.getBoundingClientRect();
    (el as unknown as Element).remove();
  }, still);
  return found;
}

/**
 * The worst contrast of each text over the pixels next to its letters, its own words hidden, at each of
 * the given seconds of every animation's clock. What script draws keeps its own time: move that with
 * `page.clock.runFor`, and leave the clock running, because this waits for two frames.
 */
export async function contrastNextToText(
  page: Page,
  texts: Locator,
  moments: readonly number[],
): Promise<number[]> {
  await texts.first().scrollIntoViewIfNeeded();
  const read = await texts.evaluateAll((all) =>
    all.map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return {
        colour: getComputedStyle(el).color,
        areas: [...range.getClientRects()]
          .filter((box) => box.width > 0 && box.height > 0)
          .map((box) => ({
            x: box.x - 2,
            y: box.y - 2,
            width: box.width + 4,
            height: box.height + 4,
          })),
      };
    }),
  );
  return withWordsHidden(page, async () => {
    const worst = read.map(() => Number.POSITIVE_INFINITY);
    for (const moment of moments) {
      await freeze(page, moment);
      for (const [i, found] of (await lowest(page, read)).entries()) {
        worst[i] = Math.min(worst[i] ?? 0, found);
      }
    }
    return worst;
  });
}

/**
 * The worst contrast of a text colour, such as `"var(--muted-foreground)"`, against any pixel of an
 * element, the words in it hidden, at each of the given seconds. Hiding them makes their `color`
 * transparent, which empties a gradient made of `currentColor` as well: give such a gradient's scene
 * a colour of its own to paint with.
 */
export async function worstContrast(
  page: Page,
  element: Locator,
  colour: string,
  moments: readonly number[],
): Promise<number> {
  await element.scrollIntoViewIfNeeded();
  const area = await element.boundingBox();
  if (!area) throw new Error("The element has no box");
  const view = page.viewportSize();
  // A picture shows the viewport alone, so the rest would go unmeasured. A pixel's part may stick out.
  if (view && (area.height > view.height + 1 || area.width > view.width + 1)) {
    throw new Error("The element doesn't fit in the viewport: make the viewport larger");
  }
  // var() and currentColor mean something only on an element.
  const resolved = await element.evaluate((el, value) => {
    const probe = document.createElement("span");
    probe.style.color = value;
    (el.parentElement ?? document.body).append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, colour);
  return withWordsHidden(page, async () => {
    let worst = Number.POSITIVE_INFINITY;
    for (const moment of moments) {
      await freeze(page, moment);
      const [found = 0] = await lowest(page, [{ colour: resolved, areas: [area] }]);
      worst = Math.min(worst, found);
    }
    return worst;
  });
}

/** What a computed style says about an element's size or place, which its content may change. */
const measured =
  /^(width|height|inline-size|block-size|top|right|bottom|left|inset.*|transform|(perspective|transform)-origin|grid-template.*)$/;

/** The computed styles of an effect's own pieces, with its animations taken off. */
function pieces(root: Locator, slug: string): Promise<Record<string, string>[]> {
  return root.evaluate(
    (el, { slug, measured }) => {
      for (const animation of el.getAnimations({ subtree: true })) animation.cancel();
      const skip = new RegExp(measured);
      const own = (piece: Element) =>
        piece.matches(".glowyx, [data-slot]") ||
        piece.getAttributeNames().some((name) => name.startsWith(`data-${slug}-`));
      return [el, ...[...el.querySelectorAll("*")].filter(own)].map((piece) => {
        const style = getComputedStyle(piece);
        const read = Object.fromEntries(
          [...style]
            .filter((name) => !name.startsWith("--") && !skip.test(name))
            .map((name) => [name, style.getPropertyValue(name)]),
        );
        // box-sizing means nothing on an inline element, or on one with no padding and no border.
        const edges = [style.padding, style.borderWidth].some((edge) => /[1-9]/.test(edge));
        if (style.display === "inline" || !edges) delete read["box-sizing"];
        return read;
      });
    },
    { slug, measured: measured.source },
  );
}

/** The checks that are the same for every effect, in every engine. What stays readable without script is for each effect's own spec. */
export function testEffectPage(
  slug: string,
  open: ReturnType<typeof itemPage>["open"],
  { scene, continuous = false, settle }: PageChecks,
): void {
  // The group says in a report which effect failed.
  test.describe(slug, { tag: "@engines" }, () => {
    test("nothing runs under reduced motion, with script or without", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (const hydrate of ["never", "now"] as const) {
        const root = await open(page, scene, { hydrate });
        await page.waitForTimeout(200);
        expect(await running(root), hydrate).toBe(0);
      }
    });

    test("an app's reset changes nothing about its pieces", async ({ page }) => {
      const plain = await pieces(await open(page, scene, { hydrate: "never" }), slug);
      const reset = await pieces(
        await open(page, scene, { hydrate: "never", host: "reset" }),
        slug,
      );
      expect(reset).toEqual(plain);
    });

    test("fits a 320px screen", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, scene);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    });

    test("prints its words, and forces no colour onto paper", async ({ page }) => {
      await page.emulateMedia({ media: "print" });
      const root = await open(page, scene);
      const found = await root.evaluate((el) => {
        const alpha = (colour: string) =>
          colour === "transparent"
            ? 0
            : Number(
                /^rgba\(.*, ([\d.]+)\)$|\/ ([\d.]+)\)$/.exec(colour)?.slice(1).find(Boolean) ?? 1,
              );
        return [el, ...el.querySelectorAll("*")].flatMap((piece) => {
          const style = getComputedStyle(piece);
          const problems: string[] = [];
          if (style.getPropertyValue("print-color-adjust") === "exact") problems.push("exact");
          const words = [...piece.childNodes].some(
            (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
          );
          if (words && piece.localName !== "style") {
            const paint = style.getPropertyValue("-webkit-text-fill-color");
            if (alpha(style.color) < 1 || alpha(paint) < 1)
              problems.push(`${style.color}, ${paint}`);
          }
          return problems.map((problem) => `${piece.localName}: ${problem}`);
        });
      });
      expect(found).toEqual([]);
    });

    if (!continuous) return;

    test("paused holds everything still, after a resize too", async ({ page }) => {
      const root = await open(page, scene);
      await expect.poll(() => running(root)).toBeGreaterThan(0);
      await expectPausedStill(
        page,
        root,
        () => page.getByRole("button", { name: "Pause motion" }).click(),
        settle,
      );
    });

    test("stands still while it is scrolled away", async ({ page }) => {
      const root = await open(page, scene);
      await expect.poll(() => running(root)).toBeGreaterThan(0);
      await page.evaluate(() => {
        document.body.style.paddingBottom = "300vh";
        window.scrollTo(0, document.body.scrollHeight);
      });
      await expect.poll(() => running(root)).toBe(0);
    });
  });
}
