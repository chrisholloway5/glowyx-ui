import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { compile } from "tailwindcss";
import { textClasses } from "../../src/lib/type-classes.js";
import type { TextStyle } from "../../src/lib/type-scale.js";

const everywhere = { tag: "@engines" };
const sheet = readFileSync(join(import.meta.dirname, "../../src/styles/type-scale.css"), "utf8");
const root = 16;

/** What Tailwind makes of the text parts' own classes. */
let utilities = "";
const classes = (["display-lg", "title-lg", "body", "caption", "code"] as const).map((size) =>
  textClasses({ size }),
);
test.beforeAll(async () => {
  const { build } = await compile("@tailwind utilities;");
  utilities = build(classes.join(" ").split(" "));
});

const text = (size: TextStyle, id: string, more = "", words = "Bread") =>
  `<p class="${textClasses({ size })}" id="${id}" ${more}>${words}</p>`;

interface Reader {
  /** The browser's text size. */
  percent?: number;
  /** Whether the page imports type-scale.css. */
  scales?: boolean;
}

async function open(page: Page, body: string, { percent = 100, scales = true }: Reader = {}) {
  await page.setContent(
    `<!doctype html><html style="font-size:${percent}%"><style>${scales ? sheet : ""}</style>
      <style>${utilities} body { margin: 0 }</style><body>${body}</body></html>`,
  );
}

const measure = (page: Page, id: string) =>
  page.locator(`#${id}`).evaluate((element) => {
    const { fontSize, fontWeight, lineHeight, letterSpacing } = getComputedStyle(element);
    const size = Number.parseFloat(fontSize);
    return {
      size,
      weight: Number(fontWeight),
      line: Number.parseFloat(lineHeight) / size,
      spacing: Number.parseFloat(letterSpacing) / size || 0,
    };
  });

for (const scales of [true, false]) {
  test(
    `a display grows from phone to desktop ${scales ? "with" : "without"} the stylesheet`,
    everywhere,
    async ({ page }) => {
      await open(page, text("display-lg", "display"), { scales });
      const sizes: number[] = [];
      for (const width of [240, 320, 560, 800, 2560]) {
        await page.setViewportSize({ width, height: 600 });
        sizes.push((await measure(page, "display")).size);
      }
      const [least = 0, phone = 0, tablet = 0, desktop = 0, wide = 0] = sizes;
      expect(least).toBeCloseTo(37, 0);
      expect(phone).toBeCloseTo(least, 0);
      expect(tablet).toBeGreaterThan(phone);
      expect(desktop).toBeGreaterThan(tablet);
      expect(desktop).toBeCloseTo(60, 0);
      expect(wide).toBeCloseTo(desktop, 0);
      const { weight, line, spacing } = await measure(page, "display");
      expect(weight).toBe(650);
      expect(line).toBeCloseTo(1.05, 2);
      expect(spacing).toBeCloseTo(-0.025, 3);
    },
  );
}

for (const width of [320, 1280]) {
  test(
    `twice the text size makes a display twice as large at ${width}px`,
    everywhere,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 600 });
      await open(page, text("display-lg", "display"));
      const { size } = await measure(page, "display");
      await open(page, text("display-lg", "display"), { percent: 200 });
      expect((await measure(page, "display")).size / size).toBeCloseTo(2, 1);
    },
  );
}

test("a display follows the container it stands in", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await open(
    page,
    `<div style="width:320px;container-type:inline-size">${text("display-lg", "display")}</div>`,
  );
  expect((await measure(page, "display")).size).toBeCloseTo(37, 0);
});

test("a part of the page can have another scale, and one inside it the first again", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await open(
    page,
    `<section class="type-compact">${text("display-lg", "compact")}
      <div class="type-standard">${text("display-lg", "standard")}</div></section>`,
  );
  expect((await measure(page, "compact")).size).toBeCloseTo(42, 0);
  expect((await measure(page, "standard")).size).toBeCloseTo(60, 0);
});

test("a reader's and a theme's factor make every size larger, and none under 12px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  const part = (id: string, style: string) =>
    `<div style="${style}">${text("display-lg", `${id}-display`)}${text("body", `${id}-body`)}
      ${text("caption", `${id}-caption`)}</div>`;
  await open(
    page,
    part("large", "--glowyx-type-scale:1.1875") +
      part("both", "--glowyx-type-scale:1.25;--glowyx-type-base:1.1") +
      part("small", "--glowyx-type-scale:0.9375"),
  );
  const size = async (id: string) => (await measure(page, id)).size;
  expect(await size("large-display")).toBeCloseTo(60 * 1.1875, 1);
  expect(await size("large-body")).toBeCloseTo(root * 1.1875, 1);
  expect(await size("large-caption")).toBeCloseTo(12 * 1.1875, 1);
  expect(await size("both-body")).toBeCloseTo(root * 1.375, 1);
  expect(await size("small-body")).toBeCloseTo(root * 0.9375, 1);
  expect(await size("small-caption")).toBeCloseTo(12, 1);
});

test("code is a part of the text it stands in, and grows with it once", async ({ page }) => {
  const code = `<code class="${textClasses({ size: "code" })}" id="code">npm</code>`;
  await open(
    page,
    `<div style="--glowyx-type-scale:1.25">${text("body", "body", "", `Run ${code}`)}</div>`,
  );
  expect((await measure(page, "code")).size).toBeCloseTo(root * 1.25 * 0.875, 1);
});

test("a theme's own steps and weight for headings reach the text", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await open(
    page,
    `<div style="--glowyx-size-lg:1.0625rem;--glowyx-size-3xl:1.625rem;--glowyx-heading-weight:500">
      ${text("body", "body")}${text("title-lg", "title")}</div>`,
    { scales: false },
  );
  expect((await measure(page, "body")).size).toBeCloseTo(17, 1);
  expect(await measure(page, "title")).toMatchObject({ size: 26, weight: 500 });
  expect((await measure(page, "body")).weight).toBe(400);
});

test("Arabic has no letter spacing and higher lines, and English inside it its own", async ({
  page,
}) => {
  await open(
    page,
    `<div lang="ar-EG" dir="rtl">${text("display-lg", "ar", "", "خبز")}
      ${text("display-lg", "en", 'lang="en"')}</div>`,
  );
  const arabic = await measure(page, "ar");
  expect(arabic.spacing).toBe(0);
  expect(arabic.line).toBeCloseTo(1.2, 2);
  const english = await measure(page, "en");
  expect(english.spacing).toBeCloseTo(-0.025, 3);
  expect(english.line).toBeCloseTo(1.05, 2);
});
