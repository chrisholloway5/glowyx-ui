import { expect, type Page, test } from "@playwright/test";
import { contrastNextToText, itemPage, picture, testEffectPage } from "./page.js";

const { open } = itemPage("media-backdrop");
testEffectPage("media-backdrop", open, { scene: "Picture" });
const tag = "@engines";

/** A second of silence. */
function silence(): Buffer {
  const samples = Buffer.alloc(8000, 128);
  const head = Buffer.alloc(44);
  head.write("RIFF", 0);
  head.writeUInt32LE(36 + samples.length, 4);
  head.write("WAVEfmt ", 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(1, 22);
  head.writeUInt32LE(8000, 24);
  head.writeUInt32LE(8000, 28);
  head.writeUInt16LE(1, 32);
  head.writeUInt16LE(8, 34);
  head.write("data", 36);
  head.writeUInt32LE(samples.length, 40);
  return Buffer.concat([head, samples]);
}

/** Answers the fixture's films, and counts how often one is asked for. */
async function serve(page: Page) {
  const asked = { film: 0, broken: 0 };
  await page.route("**/film.wav", (route) => {
    asked.film++;
    const film = silence();
    // From where the browser asks, as every server of films does: else WebKit can't begin again at the end.
    const from = Number(/^bytes=(\d+)-/.exec(route.request().headers().range ?? "")?.[1] ?? -1);
    const headers = { "accept-ranges": "bytes", "content-type": "audio/wav" };
    if (from < 0) return route.fulfill({ headers, body: film });
    const range = `bytes ${from}-${film.length - 1}/${film.length}`;
    return route.fulfill({
      status: 206,
      headers: { ...headers, "content-range": range },
      body: film.subarray(from),
    });
  });
  await page.route("**/broken.*", (route) => {
    asked.broken++;
    return route.fulfill({ contentType: "video/webm", body: "This is no film." });
  });
  return asked;
}

const film = (page: Page) => page.locator("video");
const paused = (page: Page) => film(page).evaluate((video: HTMLVideoElement) => video.paused);

/** Playwright's Safari plays only what the system has for it, which may be nothing. */
const plays = (page: Page) =>
  page.evaluate(async () => {
    const film = document.createElement("video");
    film.src = "/film.wav";
    while (!film.error && film.readyState === 0) await new Promise(requestAnimationFrame);
    return film.error === null;
  });
const noFilms = "this browser plays no films here";

for (const dark of [false, true]) {
  test(`words stay readable over a white and a black picture: ${dark ? "dark" : "light"}`, {
    tag,
  }, async ({ page }) => {
    const words = page.locator(".words");
    for (const width of [1280, 760]) {
      await page.setViewportSize({ width, height: 1500 });
      for (const scrim of ["Even", "Start", "Center", "Bottom"]) {
        for (const strength of ["Medium", "Strong"]) {
          const scene = scrim + strength;
          await open(page, scene, { dark });
          for (const contrast of await contrastNextToText(page, words, [0])) {
            expect(contrast, `${scene}, ${width}`).toBeGreaterThanOrEqual(4.5);
          }
        }
      }
    }
  });
}

test("words stay readable on a phone, with large text, right to left, and in a page inside a wide window", {
  tag,
}, async ({ page }) => {
  const words = page.locator(".words");
  for (const [scene, width, dir] of [
    ["StartStrong", 320, "ltr"],
    ["CenterPhone", 320, "ltr"],
    ["BottomPhone", 320, "ltr"],
    ["CenterLarge", 390, "ltr"],
    ["BottomLarge", 390, "ltr"],
    ["StartMedium", 1280, "rtl"],
    ["StartStrong", 760, "rtl"],
    ["InPage", 1440, "ltr"],
    ["InPage", 1920, "rtl"],
  ] as const) {
    await page.setViewportSize({ width, height: 4000 });
    await open(page, scene, { dir });
    for (const contrast of await contrastNextToText(page, words, [0])) {
      expect(contrast, `${scene}, ${width}, ${dir}`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test("the picture is clear away from the words", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1500 });
  // A white picture on a dark page: where it is clear, and where the words are.
  for (const [scene, clear, words] of [
    ["StartStrong", [0.995, 0.5], [0.003, 0.5]],
    ["CenterStrong", [0.002, 0.005], [0.5, 0.5]],
    ["BottomStrong", [0.5, 0.002], [0.5, 0.95]],
  ] as const) {
    const root = await open(page, scene, { dark: true });
    const box = await root.boundingBox();
    if (!box) throw new Error("No box");
    const seen = await picture(page, box);
    /** The darkest of a line's height, so that no letter counts. */
    const light = ([x, y]: readonly [number, number]) => {
      const [left, top] = [Math.floor(x * seen.width), Math.floor(y * seen.height)];
      return Math.min(...Array.from({ length: 24 }, (_, i) => seen.at(left, top + i)[1] ?? 0));
    };
    expect(light(clear), scene).toBeGreaterThan(200);
    expect(light(words), scene).toBeLessThan(60);
  }
});

for (const host of ["none", "reset"] as const) {
  test(`the picture fills its box and shows the part it is told to, host: ${host}`, {
    tag,
  }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await open(page, "Fill", { host });
    const roots = page.locator("[data-glowyx-media-backdrop]");
    const over = await roots.evaluateAll((all) =>
      all.map((root) => {
        const box = root.getBoundingClientRect();
        const image = root.querySelector("img")?.getBoundingClientRect() ?? box;
        return [
          box.left - image.left,
          box.top - image.top,
          image.right - box.right,
          image.bottom - box.bottom,
        ];
      }),
    );
    expect(over).toEqual([
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [48, 48, 48, 48],
    ]);

    await page.waitForFunction(() => [...document.images].every((image) => image.complete));
    const look = async (i: number) => {
      const box = await roots.nth(i).boundingBox();
      if (!box) throw new Error("No box");
      return picture(page, box);
    };
    // The box is 272 wide and the picture 356: red meets blue at 136, or at 178 from the left.
    expect((await look(0)).at(156, 100)).toEqual([0, 0, 255]);
    expect((await look(1)).at(156, 100)).toEqual([255, 0, 0]);
    // A blur takes in what lies round it, which would be the page.
    const blurred = await look(2);
    for (const [x, y] of [
      [0, 0],
      [271, 0],
      [0, 199],
      [271, 199],
      [136, 0],
    ] as const) {
      // White would be 255 everywhere. The picture goes on for two radii of the blur, and beyond them
      // lie 2.3% of a bell curve: over the two edges of a corner that lets in 12 of 255 at most.
      expect(Math.max(...blurred.at(x, y).slice(0, 2)), `${x}, ${y}`).toBeLessThanOrEqual(12);
    }
  });
}

test("asks for the film when it comes near, and plays it on screen alone", {
  tag,
}, async ({ page }) => {
  const asked = await serve(page);
  await open(page, "Below");
  await page.waitForTimeout(300);
  expect(asked.film).toBe(0);
  await expect(film(page)).toHaveCount(0);
  // Its box begins a third of a window below the edge.
  await page.evaluate(() => scrollTo(0, innerHeight * 1.7));
  await expect(film(page)).toHaveCount(1);
  test.skip(!(await plays(page)), noFilms);
  expect(await paused(page)).toBe(true);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect.poll(() => paused(page)).toBe(false);
  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect.poll(() => paused(page)).toBe(true);
  await page.getByRole("button", { name: "Resume motion" }).click();
  await expect.poll(() => paused(page)).toBe(false);
  await page.evaluate(() => scrollTo(0, 0));
  await expect.poll(() => paused(page)).toBe(true);
});

test("never asks for the film with reduced motion", { tag }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const asked = await serve(page);
  const root = await open(page, "Near");
  await page.waitForTimeout(500);
  expect(asked.film).toBe(0);
  await expect(film(page)).toHaveCount(0);
  await expect(root.locator("img")).toBeVisible();
  // And lets go of it when the visitor changes the setting.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(film(page)).toHaveCount(1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(film(page)).toHaveCount(0);
});

const middle = async (page: Page) => {
  const box = await page.locator("[data-glowyx-media-backdrop]").boundingBox();
  if (!box) throw new Error("No box");
  const { x, y, width, height } = box;
  return (await picture(page, { x: x + width / 2, y: y + height / 2, width: 2, height: 2 })).at(
    0,
    0,
  );
};

test("goes on to the next film, and keeps the picture when there is none", {
  tag,
}, async ({ page, browserName }) => {
  // Firefox tells the console of every film that it can't play.
  if (browserName === "firefox") page.removeAllListeners("console");
  const asked = await serve(page);
  await open(page, "Broken");
  await expect(page.locator("output")).toHaveText("1");
  await expect(film(page)).toHaveCount(0);
  expect(await middle(page)).toEqual([0, 0, 255]);

  asked.broken = 0;
  await open(page, "Second");
  test.skip(!(await plays(page)), noFilms);
  await expect(page.locator("[data-media-backdrop-film=shown]")).toHaveCount(1);
  expect(asked.broken).toBeGreaterThan(0);
});

test("fades the film in over the picture", { tag }, async ({ page }) => {
  await open(page, "Recorded");
  const records = await page.evaluate(
    () => "MediaRecorder" in window && "captureStream" in HTMLCanvasElement.prototype,
  );
  test.skip(!records, "this browser records no films");
  expect(await middle(page)).toEqual([0, 0, 255]);
  await page.getByRole("button", { name: "Record" }).click();
  await expect.poll(async () => (await middle(page))[1]).toBeGreaterThan(200);
  expect((await middle(page))[2]).toBeLessThan(80);
});
