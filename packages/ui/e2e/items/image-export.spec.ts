import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { build, type Rolldown } from "vite";
import type * as library from "../../src/lib/image-export.js";

const lib = join(import.meta.dirname, "..", "..", "src", "lib");
let script = "";

test.beforeAll(async () => {
  const result = await build({
    configFile: false,
    logLevel: "error",
    root: lib,
    build: {
      write: false,
      minify: false,
      lib: { entry: join(lib, "image-export.ts"), formats: ["iife"], name: "imageExport" },
    },
  });
  const [output] = (Array.isArray(result) ? result : [result]) as Rolldown.RolldownOutput[];
  script = output?.output[0].code ?? "";
});

declare const imageExport: typeof library;

declare global {
  interface Window {
    /** A picture of plain areas, each `[colour, x, y, width, height]`. */
    paint: (
      width: number,
      height: number,
      areas: [string, number, number, number, number][],
      type?: string,
    ) => Promise<Blob>;
    /** Red, green, blue and alpha at each place, and the picture's size. */
    look: (blob: Blob, places: [number, number][]) => Promise<{ size: number[]; at: number[][] }>;
  }
}

async function open(page: Page) {
  // An address of its own, so that another one is another site.
  await page.route("http://glowyx.test/", (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html><body style='margin:0'>" }),
  );
  await page.goto("http://glowyx.test/");
  await page.addScriptTag({ content: script });
  await page.evaluate(() => {
    window.paint = (width, height, areas, type = "image/png") => {
      const canvas = document.createElement("canvas");
      Object.assign(canvas, { width, height });
      const context = canvas.getContext("2d");
      for (const [color, ...area] of areas) {
        if (context) context.fillStyle = color;
        context?.fillRect(...area);
      }
      return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob as Blob), type, 1));
    };
    window.look = async (blob, places) => {
      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement("canvas");
      Object.assign(canvas, { width: bitmap.width, height: bitmap.height });
      const context = canvas.getContext("2d") as CanvasRenderingContext2D;
      context.drawImage(bitmap, 0, 0);
      return {
        size: [bitmap.width, bitmap.height],
        at: places.map(([x, y]) => [...context.getImageData(x, y, 1, 1).data]),
      };
    };
  });
}

const red = [255, 0, 0, 255];
const lime = [0, 255, 0, 255];
const blue = [0, 0, 255, 255];
const white = [255, 255, 255, 255];

test("cuts the right part out of a turned and a mirrored picture", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const seen = await page.evaluate(async () => {
    // Red to the left, lime at the top right, blue below it.
    const picture = await window.paint(41, 20, [
      ["red", 0, 0, 20, 20],
      ["lime", 20, 0, 21, 10],
      ["blue", 20, 10, 21, 10],
    ]);
    const type = "image/png";
    const crop = { x: 0, y: 20, width: 20, height: 21 };
    return [
      // Clockwise, the left side is on top; below it blue is left and lime right.
      await window.look(await imageExport.exportImage(picture, { type, rotation: 90 }), [
        [10, 19],
        [9, 20],
        [10, 20],
      ]),
      await window.look(await imageExport.exportImage(picture, { type, rotation: 90, crop }), [
        [9, 0],
        [10, 20],
      ]),
      await window.look(await imageExport.exportImage(picture, { type, flip: { x: true } }), [
        [0, 0],
        [0, 19],
        [40, 0],
      ]),
      await window.look(await imageExport.exportImage(picture, { type }), [
        [19, 9],
        [20, 9],
        [20, 10],
      ]),
    ];
  });
  expect(seen).toEqual([
    { size: [20, 41], at: [red, blue, lime] },
    { size: [20, 21], at: [blue, lime] },
    { size: [41, 20], at: [lime, blue, red] },
    { size: [41, 20], at: [red, lime, blue] },
  ]);
});

test("stands a photo upright that was taken on its side", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const seen = await page.evaluate(async () => {
    const flat = await window.paint(
      80,
      40,
      [
        ["red", 0, 0, 40, 40],
        ["blue", 40, 0, 40, 40],
      ],
      "image/jpeg",
    );
    // An EXIF block that says "turn me a quarter clockwise", put in behind the file's first two bytes.
    const exif = [0xff, 0xe1, 0, 34, 69, 120, 105, 102, 0, 0, 77, 77, 0, 42, 0, 0, 0, 8, 0, 1];
    exif.push(1, 18, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0);
    const photo = new Blob([flat.slice(0, 2), new Uint8Array(exif), flat.slice(2)], {
      type: "image/jpeg",
    });
    const src = URL.createObjectURL(photo);
    const image = new Image();
    image.src = src;
    const results = [];
    for (const source of [photo, src, image]) {
      const file = await imageExport.exportImage(source, { type: "image/png" });
      const { size, at } = await window.look(file, [
        [20, 10],
        [20, 70],
      ]);
      results.push({ size, top: (at[0]?.[0] ?? 0) > 200, bottom: (at[1]?.[2] ?? 0) > 200 });
    }
    return results;
  });
  expect(seen).toEqual(Array(3).fill({ size: [40, 80], top: true, bottom: true }));
});

test("writes the colours that the SVG filter shows", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const colors = ["#000", "#fff", "#808080", "#c33", "#2a6", "#36c", "#fc8", "#123"];
  const matrix = await page.evaluate(async (colors) => {
    const picture = await window.paint(
      160,
      20,
      colors.map((color, i) => [color, i * 20, 0, 20, 20]),
    );
    const adjust = { brightness: 12, contrast: 25, saturation: -40, warmth: 35, fade: 20 };
    const matrix = imageExport.adjustMatrix(adjust);
    const file = await imageExport.exportImage(picture, { type: "image/png", colors: matrix });
    const values = matrix.join(" ");
    document.body.innerHTML = `<svg width="0" height="0" style="position:absolute"><filter id="f" color-interpolation-filters="sRGB"><feColorMatrix values="${values}"/></filter></svg>
      <img style="display:block;filter:url(#f)" src="${URL.createObjectURL(picture)}">
      <img style="display:block" src="${URL.createObjectURL(file)}">`;
    await Promise.all([...document.images].map((image) => image.decode()));
    return matrix;
  }, colors);
  expect(matrix).toHaveLength(20);
  const shot = await page.screenshot({ clip: { x: 0, y: 0, width: 160, height: 40 } });
  const rows = await page.evaluate(
    async ({ shot, places }) => {
      const blob = await (await fetch(`data:image/png;base64,${shot}`)).blob();
      const { at } = await window.look(blob, places);
      return at;
    },
    {
      shot: shot.toString("base64"),
      places: [10, 30].flatMap((y) => colors.map((_, i) => [i * 20 + 10, y] as [number, number])),
    },
  );
  colors.forEach((color, i) => {
    rows[i]?.forEach((value, channel) => {
      const written = rows[i + colors.length]?.[channel] ?? -1;
      expect(Math.abs(value - written), `${color}, channel ${channel}`).toBeLessThanOrEqual(2);
    });
  });
});

test("leaves no line at an edge, and nothing black in a JPEG", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const { edges, clear, unknown, drawing } = await page.evaluate(async () => {
    const page = await window.paint(301, 201, [["#fff", 0, 0, 301, 201]]);
    const crop = { x: 0.4, y: 0.4, width: 300.9, height: 200.9 };
    const cut = await imageExport.exportImage(page, { crop, width: 90, type: "image/png" });
    const [w, h] = (await window.look(cut, [])).size as [number, number];
    const edges = await window.look(cut, [
      [0, 0],
      [w - 1, 0],
      [0, h - 1],
      [w - 1, h - 1],
      [w >> 1, h - 1],
    ]);
    const empty = await window.paint(10, 10, []);
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="20"><path fill="blue" d="M0 0h30v20H0z"/></svg>';
    const drawing = new Blob([svg], { type: "image/svg+xml" });
    return {
      edges: edges.at,
      clear: await window.look(
        await imageExport.exportImage(empty, {
          type: "image/jpeg",
          colors: imageExport.adjustMatrix({ brightness: -50 }),
        }),
        [[5, 5]],
      ),
      unknown: await window.look(
        await imageExport.exportImage(empty, { type: "image/jpeg", background: "no-colour" }),
        [[5, 5]],
      ),
      drawing: await window.look(await imageExport.exportImage(drawing, { type: "image/png" }), [
        [29, 19],
      ]),
    };
  });
  expect(edges).toEqual(Array(5).fill(white));
  expect(clear.at).toEqual([white]);
  expect(unknown.at).toEqual([white]);
  expect(drawing).toEqual({ size: [30, 20], at: [blue] });
});

test("says that another site doesn't allow it", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const picture = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  );
  await page.route("http://other.test/**", (route) =>
    route.request().url().endsWith("gone.png")
      ? route.fulfill({ status: 404 })
      : route.fulfill({
          contentType: "image/png",
          body: picture,
          headers: route.request().url().endsWith("open.png")
            ? { "Access-Control-Allow-Origin": "*" }
            : // Playwright lets everybody read what doesn't say.
              { "Access-Control-Allow-Origin": "http://nobody.test" },
        }),
  );
  const reasons = await page.evaluate(async () => {
    const image = new Image();
    image.src = "http://other.test/shut.png?image";
    await image.decode();
    const sources = [image, "http://other.test/shut.png", "http://other.test/gone.png"];
    sources.push("http://other.test/open.png");
    return Promise.all(
      sources.map((source) =>
        imageExport.exportImage(source).then(
          () => "exported",
          (error: library.ImageExportError) => error.reason,
        ),
      ),
    );
  });
  expect(reasons).toEqual(["cross-origin", "cross-origin", "decode", "exported"]);
});
