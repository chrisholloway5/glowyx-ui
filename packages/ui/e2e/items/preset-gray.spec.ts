import { expect, test } from "@playwright/test";
import { Badge, Card, CardDescription, Input } from "glowyx-ui";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { brands, brandValues } from "../../../../scripts/theme/presets/brand.ts";
import { grays, grayValues, quietTokens } from "../../../../scripts/theme/presets/grays.ts";
import { openWith, paintedIn, sheetOf, styles, theme } from "./colour-classes.js";
import { openStyled } from "./styled-page.js";

const everywhere = { tag: "@engines" };
const grayCss = sheetOf("preset-gray");
const day = { background: "rgb(1, 0, 0)", primary: "rgb(0, 1, 0)" };
const night = { background: "rgb(2, 0, 0)", primary: "rgb(0, 2, 0)" };
const a = theme("a", day, night);

const valuesOf = (name: string, mode: "light" | "dark") => {
  const gray = grays[name];
  if (!gray) throw new Error(`No grey ${name}`);
  return grayValues(gray, mode);
};

test("each has its twelve colours, on a page and on a part", everywhere, async ({ page }) => {
  await openWith(page, styles, grayCss);
  const tokens = quietTokens.map((token) => `var(--${token})`);
  for (const name of Object.keys(grays)) {
    for (const [classes, mode] of [
      [`grays-${name}`, "light"],
      [`dark grays-${name}`, "dark"],
      [`grays-sand > dark > grays-${name}`, "dark"],
      [`grays-${name} > dark > light`, "light"],
    ] as const) {
      const all = await paintedIn(page, classes, [
        ...tokens,
        ...Object.values(valuesOf(name, mode)),
      ]);
      expect(all.slice(0, tokens.length), classes).toEqual(all.slice(tokens.length));
    }
  }
});

for (const [order, css] of [
  ["after the theme", [styles, a, grayCss, sheetOf("preset-brand")]],
  ["before the theme", [sheetOf("preset-brand"), grayCss, a, styles]],
] as const) {
  test(`goes with a theme and a brand: ${order}`, everywhere, async ({ page }) => {
    await openWith(page, ...css);
    const teal = brandValues(
      brands.teal ?? { hue: 0, light: ["", "", ""], dark: ["", "", ""] },
      "dark",
    );
    for (const [classes, background, primary] of [
      ["theme-a grays-sage", valuesOf("sage", "light").background, day.primary],
      ["theme-a > dark grays-sage", valuesOf("sage", "dark").background, night.primary],
      ["grays-sage > theme-a", day.background, day.primary],
      ["dark grays-sage brand-teal", valuesOf("sage", "dark").background, teal.primary],
      ["brand-teal > dark grays-sage", valuesOf("sage", "dark").background, teal.primary],
    ] as const) {
      const all = await paintedIn(page, classes, [
        "var(--background)",
        "var(--primary)",
        background,
        primary,
      ]);
      expect(all.slice(0, 2), classes).toEqual(all.slice(2));
    }
  });
}

test("cards, lines, fields and words follow, in the part alone", async ({ page }) => {
  const scene = renderToStaticMarkup(
    h(
      "div",
      { className: "glowyx bg-background" },
      h(Card, null, h(CardDescription, null, "Quiet"), h(Input, { "aria-label": "Name" })),
      h(Badge, { variant: "secondary" }, "New"),
    ),
  );
  for (const mode of ["light", "dark"] as const) {
    await openStyled(page, `<div>${scene}</div><div class="grays-clay">${scene}</div>`, {
      root: mode,
      host: grayCss,
    });
    const wanted = valuesOf("clay", mode);
    const [outside, inside, expected] = await page.evaluate(
      (colours) => {
        const read = (part: Element) => {
          const at = (selector: string) =>
            getComputedStyle(part.querySelector(selector) ?? document.body);
          return {
            page: at("div").backgroundColor,
            card: at("[data-slot=card]").backgroundColor,
            line: at("[data-slot=card]").borderTopColor,
            words: at("[data-slot=card-description]").color,
            field: at("[data-slot=input]").borderTopColor,
            badge: at("[data-slot=badge]").backgroundColor,
          };
        };
        const [first, second] = document.querySelectorAll("body > div");
        if (!first || !second) throw new Error("no parts");
        return [
          read(first),
          read(second),
          colours.map((colour) => {
            document.body.style.color = colour;
            return getComputedStyle(document.body).color;
          }),
        ] as const;
      },
      [
        wanted.background,
        wanted.card,
        wanted.border,
        wanted["muted-foreground"],
        wanted.input,
        wanted.secondary,
      ],
    );
    expect(Object.values(inside), mode).toEqual(expected);
    // The rest of the page keeps the default theme's.
    expect(outside.page, mode).not.toBe(inside.page);
    expect(outside.words, mode).not.toBe(inside.words);
  }
});
