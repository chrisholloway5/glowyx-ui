import { expect, type Page, test } from "@playwright/test";
import { itemPage, picture, testEffectPage } from "./page.js";

const everywhere = { tag: "@engines" };
const { open } = itemPage("texture");
testEffectPage("texture", open, { scene: "Rounded" });

const materials = ["grain", "paper", "linen", "brushed", "speckle", "scanlines"] as const;

/** Every pixel of a box, as red, green and blue. */
async function pixels(page: Page, name: string): Promise<number[][]> {
  const box = await page.getByTestId(name).boundingBox();
  if (!box) throw new Error(`No ${name}`);
  const { width, height, at } = await picture(page, box);
  return Array.from({ length: width * height }, (_, i) => at(i % width, Math.floor(i / width)));
}

const luminance = (rgb: readonly number[]) => {
  const [r = 0, g = 0, b = 0] = rgb.map((value) => {
    const share = value / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const mean = (values: readonly number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

for (const dark of [false, true]) {
  test(
    `muted text on the page has 4.5:1 on every dot of the strongest: ${dark ? "dark" : "light"}`,
    everywhere,
    async ({ page }) => {
      await open(page, "OnThePage", { dark });
      const text = luminance((await pixels(page, "muted"))[0] ?? []);
      for (const material of materials) {
        const lowest = Math.min(
          ...(await pixels(page, material)).map((rgb) => contrast(luminance(rgb), text)),
        );
        expect(lowest, material).toBeGreaterThanOrEqual(4.5);
      }
    },
  );
}

test("no dot of the strongest is further from white than 8%", everywhere, async ({ page }) => {
  await open(page, "OnWhite");
  for (const material of materials) {
    const values = (await pixels(page, material)).flat();
    expect(Math.min(...values), material).toBeGreaterThanOrEqual(234);
    expect(Math.min(...values), material).toBeLessThan(250);
  }
});

test("there is as much black as white in each", everywhere, async ({ page }) => {
  await open(page, "OnGrey");
  for (const material of materials) {
    const values = (await pixels(page, material)).map(([red = 0]) => red);
    expect(Math.max(...values), material).toBeGreaterThan(131);
    expect(Math.min(...values), material).toBeLessThan(125);
    expect(Math.abs(mean(values) - 128), material).toBeLessThan(1);
  }
});

test(
  "it lies behind the content, or over it with presses going through",
  everywhere,
  async ({ page }) => {
    await open(page, "Over");
    const looks = async (name: string) => new Set((await pixels(page, name)).map(String)).size;
    // The link's own words are in it, but no black and white all over.
    const grey = (await pixels(page, "behind")).filter((rgb) => String(rgb) === "128,128,128");
    expect(grey.length).toBeGreaterThan(240 * 128 * 0.9);
    expect(await looks("over")).toBeGreaterThan(3);
    await page.getByRole("link", { name: "Over" }).click();
    await expect(page).toHaveURL(/#there$/);
  },
);

for (const deviceScaleFactor of [1, 2]) {
  test.describe(`at ${deviceScaleFactor} dots per pixel`, () => {
    test.use({ deviceScaleFactor });

    test("one dot of the grain is one dot of the screen", everywhere, async ({ page }) => {
      const root = await open(page, "AtFullStrength");
      const size = await root.evaluate((el) => getComputedStyle(el).backgroundSize);
      expect(size).toBe(deviceScaleFactor === 1 ? "64px 64px" : "32px 32px");
    });
  });
}
