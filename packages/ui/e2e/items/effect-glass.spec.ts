import { expect, type Page, test } from "@playwright/test";
import { classesOf } from "../../../../scripts/theme/effects/sheets.ts";
import { needs } from "./engines.js";
import { openStyled } from "./styled-page.js";

const everywhere = { tag: "@engines" };
const names = classesOf("effect-glass");
const panes = names
  .map((name) => `<div class="pane ${name}">Words<p class="glass-thin-card">Inside</p></div>`)
  .join("");

/** What stands between a pane's text and the page: the fill's strength, and the filter. */
const seen = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((all) =>
    all.map((el) => {
      const { backgroundColor, backdropFilter } = getComputedStyle(el);
      const [, alpha = "1"] =
        /[,/]\s*([\d.]+)\)$/.exec(/rgba|\//.test(backgroundColor) ? backgroundColor : "") ?? [];
      return { alpha: Number(alpha), filter: backdropFilter };
    }),
  );

test("a pane blurs the page, and one inside it only has a tint", everywhere, async ({ page }) => {
  await openStyled(page, panes);
  for (const { alpha, filter } of await seen(page, ".pane")) {
    expect(filter).toMatch(/^blur\(\d+px\) saturate\(1\.4\)$/);
    expect(alpha).toBeLessThan(1);
    expect(alpha).toBeGreaterThan(0.7);
  }
  const inside = await seen(page, ".pane > p");
  expect(inside.map(({ filter }) => filter)).toEqual(names.map(() => "none"));
  expect(inside.filter(({ alpha }) => Math.abs(alpha - 0.06) < 0.01)).toHaveLength(6);
});

test("--glowyx-glass-alpha moves all three strengths", everywhere, async ({ page }) => {
  await openStyled(page, panes, { host: ":root{--glowyx-glass-alpha:85%}" });
  const alphas = (await seen(page, ".pane")).map(({ alpha }) => Math.round(alpha * 100));
  expect([...new Set(alphas)]).toEqual([77, 87, 95]);
});

for (const [name, value] of [
  ["prefers-reduced-transparency", "reduce"],
  ["prefers-contrast", "more"],
] as const) {
  test(`is solid with ${name}: ${value}`, async ({ page, browserName }) => {
    if (name === "prefers-contrast") await page.emulateMedia({ contrast: value });
    else {
      needs("less transparency", browserName);
      const client = await page.context().newCDPSession(page);
      await client.send("Emulation.setEmulatedMedia", { features: [{ name, value }] });
    }
    for (const root of ["", "dark"]) {
      await openStyled(page, panes, { root });
      for (const { alpha, filter } of await seen(page, ".pane, .pane > p")) {
        expect({ alpha, filter }).toEqual({ alpha: 1, filter: "none" });
      }
    }
  });
}
