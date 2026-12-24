import { expect, test } from "@playwright/test";
import { Card, CardDescription, Input } from "glowyx-ui";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { grays, grayValues } from "../../../../scripts/theme/presets/grays.ts";
import { defaultValues, loadGroups } from "../../../../scripts/theme/tokens.ts";
import { openWith, paintedIn, sheetOf, styles, theme } from "./colour-classes.js";
import { openStyled } from "./styled-page.js";

const everywhere = { tag: "@engines" };
const nightCss = sheetOf("preset-night");
const grayCss = sheetOf("preset-gray");
const ours = defaultValues(loadGroups());
const themeA = {
  light: { background: "rgb(200, 220, 240)", card: "rgb(210, 230, 250)" },
  dark: { background: "rgb(0, 20, 60)", card: "rgb(10, 40, 90)" },
};
const a = theme("a", themeA.light, themeA.dark);
const sand = grayValues(grays.sand ?? { hue: 0, chroma: 0 }, "dark");

type Pair = { background?: string; card?: string };
const mixed = ({ background, card }: Pair, page: number, pane: number, other: string) => ({
  background: `color-mix(in oklab, ${background} ${page}%, ${other})`,
  card: `color-mix(in oklab, ${card} ${pane}%, ${other})`,
});
const dim = (from: Pair) => mixed(from, 95, 95, "white");
const black = (from: Pair) => mixed(from, 0, 60, "black");

for (const [order, css] of [
  ["after the others", [styles, a, grayCss, nightCss]],
  ["before the others", [nightCss, grayCss, a, styles]],
] as const) {
  test(`the nearest night mixes what is there: ${order}`, everywhere, async ({ page }) => {
    await openWith(page, ...css);
    for (const [classes, wanted] of [
      ["dark night-dim", dim(ours.dark)],
      ["dark night-black", black(ours.dark)],
      ["dark > night-dim", dim(ours.dark)],
      ["night-dim > dark", dim(ours.dark)],
      ["dark night-black > night-dim > dark", dim(ours.dark)],
      ["dark night-dim > night-black", black(ours.dark)],
      ["dark night-dim > night-normal", ours.dark],
      ["dark night-dim > night-normal > dark", ours.dark],
      // With a theme and a grey, on the same element and inside.
      ["dark theme-a night-dim", dim(themeA.dark)],
      ["night-black > theme-a > dark", black(themeA.dark)],
      ["dark night-black > theme-a", black(themeA.dark)],
      ["dark grays-sand night-dim", dim(sand)],
      ["dark night-black > theme-a > grays-sand", black(sand)],
      // By day there is no night.
      ["night-dim", ours.light],
      ["light night-black", ours.light],
      ["night-dim > theme-a", themeA.light],
      ["dark night-dim > light", ours.light],
      ["dark night-dim > light theme-a", themeA.light],
      ["dark night-dim > light > theme-a", themeA.light],
      ["dark > light night-black", ours.light],
      ["dark > light > night-black", ours.light],
      ["dark night-dim > light > dark", dim(ours.dark)],
    ] as const) {
      const all = await paintedIn(page, classes, [
        "var(--background)",
        "var(--card)",
        wanted.background ?? "",
        wanted.card ?? "",
      ]);
      expect(all.slice(0, 2), classes).toEqual(all.slice(2));
    }
  });
}

test("a page that sets its own light colours keeps them", everywhere, async ({ page }) => {
  const own = ":root, .dark .light { --background: rgb(1, 2, 3); --card: rgb(4, 5, 6) }";
  await openWith(page, styles, nightCss, own);
  for (const classes of ["night-dim", " > night-black", "dark > light > night-black"]) {
    expect(await paintedIn(page, classes, ["var(--background)", "var(--card)"]), classes).toEqual([
      "1 2 3 255",
      "4 5 6 255",
    ]);
  }
});

test("does the same in a shadow root, on its host and inside", everywhere, async ({ page }) => {
  for (const [host, inside, black] of [
    ["dark night-black", "", true],
    ["night-black", "dark", true],
    ["night-black", "", false],
    ["dark night-black", "light", false],
    ["dark night-black", "night-normal", false],
    ["dark", "night-black", true],
  ] as const) {
    await page.setContent(
      `<div class="${host}"><template shadowrootmode="open"><style>${styles}${nightCss}</style><div class="${inside}"><i style="color: var(--background)"></i></div></template></div>`,
    );
    const lightness = await page.evaluate(() => {
      const brush = document.createElement("canvas").getContext("2d");
      const el = document.querySelector("body > div")?.shadowRoot?.querySelector("i");
      if (!brush || !el) throw new Error("nothing to look at");
      brush.fillStyle = getComputedStyle(el).color;
      brush.fillRect(0, 0, 1, 1);
      return Math.max(...brush.getImageData(0, 0, 1, 1).data.slice(0, 3));
    });
    expect(lightness === 0, `${host} round ${inside}`).toBe(black);
  }
});

test("on black the cards are not black, and fields and words are lighter in dim", async ({
  page,
}) => {
  const scene = renderToStaticMarkup(
    h(Card, null, h(CardDescription, null, "Quiet"), h(Input, { "aria-label": "Name" })),
  );
  const looks: Record<string, Record<string, number>> = {};
  for (const night of ["normal", "dim", "black"]) {
    await openStyled(page, scene, {
      root: `dark night-${night}`,
      host: `${nightCss} body { background: var(--background) }`,
    });
    looks[night] = await page.evaluate(() => {
      const brush = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      if (!brush) throw new Error("no canvas");
      /** How light the colour is, from 0 to 255. */
      const light = (selector: string, name: "backgroundColor" | "borderTopColor" | "color") => {
        brush.fillStyle = getComputedStyle(document.querySelector(selector) as Element)[name];
        brush.fillRect(0, 0, 1, 1);
        const [red = 0, green = 0, blue = 0] = brush.getImageData(0, 0, 1, 1).data;
        return (red + green + blue) / 3;
      };
      return {
        page: light("body", "backgroundColor"),
        card: light("[data-slot=card]", "backgroundColor"),
        words: light("[data-slot=card-description]", "color"),
        field: light("[data-slot=input]", "borderTopColor"),
      };
    });
  }
  const { normal, dim, black } = looks;
  if (!normal || !dim || !black) throw new Error("Nothing was looked at");
  expect(black.page).toBe(0);
  expect(black.card).toBeGreaterThan(3);
  expect(black.card).toBeLessThan(normal.card ?? 0);
  for (const part of ["page", "card", "words", "field"]) {
    expect(dim[part], part).toBeGreaterThan(normal[part] ?? 0);
  }
});
