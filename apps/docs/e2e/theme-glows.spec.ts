import { expect, test } from "@playwright/test";
import { effectPage, worstContrast } from "../../../packages/ui/e2e/items/page.ts";
import { themeOf } from "../src/theme/make-theme.ts";
import { defaultSettings } from "../src/theme/settings.ts";

/**
 * The maker works out how much of a glow may lie under text (`glowUnderText`). Here the effects
 * themselves say whether that is right, as pictures: the moments and sizes are those of their own tests.
 */
const effects = [
  {
    slug: "aurora",
    scene: "Hero",
    text: "h1",
    windows: [[1440, 1000]],
    moments: [...Array.from({ length: 18 }, (_, i) => i * 4), 1666, 9044, 9177],
    // The heading alone, without a word to see, where a hero has its text.
    style:
      "[data-testid=hero]{height:900px}button{visibility:hidden}h1{position:absolute;inset:144px 24px;opacity:0}",
  },
  {
    slug: "beams",
    scene: "Bare",
    text: "section",
    windows: [
      [320, 560],
      [1440, 800],
    ],
    moments: [0, 10, 17],
    style: "",
  },
  {
    slug: "waves",
    scene: "Bare",
    text: "section",
    windows: [
      [320, 560],
      [1440, 800],
    ],
    moments: [0, 5, 10, 17, 26],
    style: "",
  },
] as const;

/** Ours, the brightest, a pink that is hard in both modes, a grey, and a coral that is the third glow itself. */
const brands = [undefined, "#e6ff00", "#be185d", "#808080", "#ff626b"];

for (const { slug, scene, text, windows, moments, style } of effects) {
  test.describe(slug, () => {
    const { open } = effectPage(slug);
    for (const brand of brands) {
      for (const mode of ["light", "dark"] as const) {
        test(`small print stays readable over ${slug}, ${brand ?? "ours"}, ${mode}`, async ({
          page,
        }) => {
          test.setTimeout(180_000);
          const css = brand ? themeOf({ ...defaultSettings, brand }).css : "";
          for (const [width, height] of windows) {
            await page.setViewportSize({ width, height });
            await open(page, scene, { dark: mode === "dark" });
            const colour = () =>
              page.evaluate(() =>
                getComputedStyle(document.documentElement).getPropertyValue("--glow-1"),
              );
            const ours = await colour();
            // Playwright takes no empty style.
            await page.addStyleTag({ content: `${css}${style}/**/` });
            expect((await colour()) === ours, "wears our own glow").toBe(!brand);
            const worst = await worstContrast(
              page,
              page.locator(text),
              "var(--muted-foreground)",
              moments,
            );
            expect(worst, `${width} × ${height}`).toBeGreaterThanOrEqual(4.5);
          }
        });
      }
    }
  });
}
