import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

const everywhere = { tag: "@engines" };
const scale = readFileSync(join(import.meta.dirname, "../../src/styles/type-scale.css"), "utf8");
const root = 16;

/** One display in the text part's words, in a page whose reader set the letters to `percent`. */
async function open(page: Page, body: string, percent = 100) {
  await page.setContent(
    `<!doctype html><html style="font-size:${percent}%"><style>${scale}</style><style>
      body { margin: 0 }
      .display {
        font-size: var(--glowyx-text-display-lg-size);
        line-height: calc(var(--glowyx-text-display-lg-line) + var(--glowyx-text-leading-extra, 0));
        letter-spacing: calc(var(--glowyx-text-display-lg-spacing) * var(--glowyx-text-tracking, 1));
      }
    </style><body>${body}</body></html>`,
  );
}

const measure = (page: Page, selector = ".display") =>
  page.locator(selector).evaluate((element) => {
    const { fontSize, lineHeight, letterSpacing } = getComputedStyle(element);
    const size = Number.parseFloat(fontSize);
    return {
      size,
      line: Number.parseFloat(lineHeight) / size,
      spacing: Number.parseFloat(letterSpacing) / size || 0,
    };
  });

test(
  "a display grows from phone to desktop, and never past its ends",
  everywhere,
  async ({ page }) => {
    await open(page, '<p class="display">Bread</p>');
    const sizes: number[] = [];
    for (const width of [240, 320, 560, 800, 2560]) {
      await page.setViewportSize({ width, height: 600 });
      sizes.push((await measure(page)).size);
    }
    const [least = 0, phone = 0, tablet = 0, desktop = 0, wide = 0] = sizes;
    expect(least).toBeCloseTo(2.5 * root, 0);
    expect(phone).toBeCloseTo(least, 0);
    expect(tablet).toBeGreaterThan(phone);
    expect(desktop).toBeGreaterThan(tablet);
    expect(desktop).toBeCloseTo(4.5 * root, 0);
    expect(wide).toBeCloseTo(desktop, 0);
  },
);

for (const width of [320, 1280]) {
  test(
    `twice the text size makes a display twice as large at ${width}px`,
    everywhere,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 600 });
      await open(page, '<p class="display">Bread</p>');
      const { size } = await measure(page);
      await open(page, '<p class="display">Bread</p>', 200);
      expect((await measure(page)).size / size).toBeCloseTo(2, 1);
    },
  );
}

test("a display follows the container it stands in", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await open(
    page,
    '<div style="width:320px;container-type:inline-size"><p class="display">Bread</p></div>',
  );
  expect((await measure(page)).size).toBeCloseTo(2.5 * root, 0);
});

test("a part of the page can have another scale, and one inside it the first again", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await open(
    page,
    `<section data-type-scale="compact"><p class="display" id="compact">Bread</p>
      <div data-type-scale="standard"><p class="display" id="standard">Bread</p></div></section>`,
  );
  expect((await measure(page, "#compact")).size).toBeCloseTo(3 * root, 0);
  expect((await measure(page, "#standard")).size).toBeCloseTo(4.5 * root, 0);
});

test("Arabic has no letter spacing and higher lines, and English inside it its own", async ({
  page,
}) => {
  await open(
    page,
    `<div lang="ar-EG" dir="rtl"><p class="display" id="ar">خبز</p>
      <p class="display" id="en" lang="en">Bread</p></div>`,
  );
  const arabic = await measure(page, "#ar");
  expect(arabic.spacing).toBe(0);
  expect(arabic.line).toBeCloseTo(1.2, 2);
  const english = await measure(page, "#en");
  expect(english.spacing).toBeCloseTo(-0.025, 3);
  expect(english.line).toBeCloseTo(1.05, 2);
});
