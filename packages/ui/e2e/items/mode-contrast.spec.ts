import { expect, type Page, test } from "@playwright/test";
import { Badge, Button, Card, CardDescription, Input, Link } from "glowyx-ui";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { brands, brandValues } from "../../../../scripts/theme/presets/brand.ts";
import { contrastValues } from "../../../../scripts/theme/presets/contrast.ts";
import { defaultValues, loadGroups } from "../../../../scripts/theme/tokens.ts";
import { openWith, paintedIn, sheetOf, styles, theme } from "./colour-classes.js";
import { needs } from "./engines.js";
import { openStyled } from "./styled-page.js";

const everywhere = { tag: "@engines" };
const contrastCss = sheetOf("mode-contrast");
const others = ["preset-brand", "preset-gray", "preset-night", "mode-signals"].map(sheetOf);
const ours = defaultValues(loadGroups());
const a = theme("a", { primary: "rgb(0, 90, 60)" }, { primary: "rgb(90, 220, 170)" });

type Mode = "light" | "dark";
const looked = ["primary", "primary-foreground", "muted", "muted-foreground", "border", "success"];
const read = looked.map((token) => `var(--${token})`);

/** The same colours worked out by the browser on a page without the mode. */
const wantedIn = (mode: Mode, primary = ours[mode].primary) => {
  const values: Record<string, string> = contrastValues(mode);
  const own: Record<string, string> = {
    background: ours[mode].background ?? "",
    foreground: ours[mode].foreground ?? "",
    [`glowyx-${mode}-primary`]: primary ?? "",
  };
  const written = (value: string): string =>
    value.replace(
      /var\(--([a-z0-9-]+)(?:, ((?:[^()]|\([^()]*\))*))?\)/g,
      (_, name, other) => own[name] ?? other ?? `var(--${name})`,
    );
  return looked.map((token) => written(values[token] ?? ""));
};
const plainIn = (mode: Mode, primary = ours[mode].primary) =>
  looked.map((token) => (token === "primary" ? primary : ours[mode][token]) ?? "");
const teal = (mode: Mode) => {
  if (!brands.teal) throw new Error("There is no teal");
  return brandValues(brands.teal, mode).primary;
};

const day = "rgb(0, 90, 60)";
const night = "rgb(90, 220, 170)";

for (const [order, css] of [
  ["after the others", [styles, a, ...others, contrastCss]],
  ["before the others", [contrastCss, ...others, a, styles]],
] as const) {
  test(
    `the class lifts what is there, and the nearest counts: ${order}`,
    everywhere,
    async ({ page }) => {
      await openWith(page, ...css);
      for (const [classes, wanted] of [
        ["contrast-more", wantedIn("light")],
        ["dark contrast-more", wantedIn("dark")],
        ["dark > contrast-more", wantedIn("dark")],
        ["contrast-more > dark", wantedIn("dark")],
        ["dark contrast-more > light", wantedIn("light")],
        // A theme, a brand colour or a grey, on the same element and inside.
        ["theme-a contrast-more", wantedIn("light", day)],
        ["contrast-more > theme-a", wantedIn("light", day)],
        ["contrast-more > theme-a > dark", wantedIn("dark", night)],
        ["brand-teal > contrast-more", wantedIn("light", teal("light"))],
        ["dark contrast-more > brand-teal", wantedIn("dark", teal("dark"))],
        // Back to the theme's own.
        ["contrast-more > contrast-normal", plainIn("light")],
        ["dark contrast-more > contrast-normal", plainIn("dark")],
        ["contrast-more > contrast-normal > theme-a", plainIn("light", day)],
        ["contrast-more > contrast-normal theme-a", plainIn("light", day)],
        ["contrast-more > contrast-normal > dark", plainIn("dark")],
        ["contrast-normal > contrast-more > theme-a", wantedIn("light", day)],
        // Nobody asked.
        ["", plainIn("light")],
        ["dark contrast-normal", plainIn("dark")],
      ] as const) {
        const all = await paintedIn(page, classes, [...read, ...wanted]);
        expect(all.slice(0, read.length), classes).toEqual(all.slice(read.length));
      }
    },
  );

  test(`the system's setting does it by itself: ${order}`, everywhere, async ({ page }) => {
    await page.emulateMedia({ contrast: "more" });
    await openWith(page, ...css);
    for (const [classes, wanted] of [
      ["", wantedIn("light")],
      ["dark", wantedIn("dark")],
      ["dark night-normal > theme-a", wantedIn("dark", night)],
      [" > brand-teal > dark", wantedIn("dark", teal("dark"))],
      // Unless the app or a part of it says no.
      ["contrast-normal", plainIn("light")],
      ["dark contrast-normal > theme-a", plainIn("dark", night)],
      [" > contrast-normal", plainIn("light")],
      [" > contrast-normal > dark", plainIn("dark")],
      ["contrast-normal > contrast-more > dark", wantedIn("dark")],
    ] as const) {
      const all = await paintedIn(page, classes, [...read, ...wanted]);
      expect(all.slice(0, read.length), classes).toEqual(all.slice(read.length));
    }
  });

  test(
    `it wins over whatever stands on the same element: ${order}`,
    everywhere,
    async ({ page }) => {
      await openWith(page, ...css);
      const all = "dark theme-a brand-teal grays-sand signals-clear night-dim";
      for (const [contrast, classes] of [
        ["no-preference", `${all} contrast-more`],
        ["no-preference", `contrast-more > ${all}`],
        ["more", all],
        ["more", ` > ${all}`],
      ] as const) {
        await page.emulateMedia({ contrast });
        const [quiet, words, label, ground] = await paintedIn(page, classes, [
          "var(--muted-foreground)",
          "var(--foreground)",
          "var(--destructive-foreground)",
          "var(--background)",
        ]);
        expect([quiet, label], classes).toEqual([words, ground]);
      }
    },
  );
}

const scene = renderToStaticMarkup(
  h(
    Card,
    null,
    h(CardDescription, null, "Quiet"),
    h(Input, { "aria-label": "Name", placeholder: "Ada" }),
    h(Button, { disabled: true }, "Save"),
    h(Badge, { variant: "secondary" }, "New"),
    h(Link, { href: "#terms", variant: "quiet" }, "Terms"),
    h("div", { className: "glass-thin-card", "data-testid": "glass" }, "Glass"),
  ),
);

/** How the parts of the scene look. */
const look = (page: Page) =>
  page.evaluate(() => {
    const brush = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!brush) throw new Error("no canvas");
    const pixel = (colour: string) => {
      brush.clearRect(0, 0, 1, 1);
      brush.fillStyle = colour;
      brush.fillRect(0, 0, 1, 1);
      return brush.getImageData(0, 0, 1, 1).data.join(" ");
    };
    const of = (selector: string, pseudo?: string) =>
      getComputedStyle(document.querySelector(selector) as Element, pseudo);
    return {
      words: pixel(of("[data-slot=card]").color),
      quiet: pixel(of("[data-slot=card-description]").color),
      placeholder: pixel(of("[data-slot=input]", "::placeholder").color),
      disabled: of("button").opacity,
      link: of("a").textDecorationLine,
      glass: pixel(of("[data-testid=glass]").backgroundColor),
      card: pixel(of("[data-slot=card]").backgroundColor),
    };
  });

test("components get frames and full words", async ({ page }) => {
  await openStyled(page, scene, { root: "contrast-more", host: contrastCss });
  const more = await look(page);
  expect(more.quiet).toBe(more.words);
  expect(more.placeholder).toBe(more.words);
  expect(more.glass).toBe(more.card);
  expect(more).toMatchObject({ disabled: "0.7", link: "underline" });

  await openStyled(page, `<div class="contrast-normal">${scene}</div>`, {
    root: "contrast-more",
    host: contrastCss,
  });
  const back = await look(page);
  await openStyled(page, scene, { host: contrastCss });
  const without = await look(page);
  expect(back).toEqual(without);
  expect(without).toMatchObject({ disabled: "0.5", link: "none" });
});

test("forced colours stay as they are", async ({ page, browserName }) => {
  needs("forced colours", browserName);
  await page.emulateMedia({ forcedColors: "active" });
  const forced: unknown[] = [];
  for (const host of ["", contrastCss]) {
    await openStyled(page, scene, { root: "contrast-more", host });
    const { quiet, disabled, link } = await look(page);
    forced.push({ quiet, disabled, link });
  }
  expect(forced[1]).toEqual(forced[0]);
});

test("a class of the app's own that only has such a word in it changes no colour", async ({
  page,
}) => {
  await page.emulateMedia({ contrast: "more" });
  // As Tailwind writes a colour that the app calls brand, theme or night.
  const own = ["bg-brand-500", "text-theme-900", "bg-night-800", "dark:from-brand-50"];
  await page.setContent(
    `<style>${styles}</style><style>${contrastCss}</style><style>.shop { --primary: ${day} }</style>
    <div class="shop">${own.map((name) => `<p class="p-4 ${name}"><i style="color: var(--primary)">Buy</i></p>`).join("")}</div>`,
  );
  for (const name of own) {
    await expect(page.locator(`[class="p-4 ${name}"] i`), name).toHaveCSS("color", day);
  }
});
