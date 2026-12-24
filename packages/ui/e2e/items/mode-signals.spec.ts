import { expect, test } from "@playwright/test";
import { Alert, Button } from "glowyx-ui";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { signals, signalValues } from "../../../../scripts/theme/presets/signals.ts";
import { openWith, paintedIn, sheetOf, styles, theme } from "./colour-classes.js";
import { openStyled } from "./styled-page.js";

const everywhere = { tag: "@engines" };
const signalsCss = sheetOf("mode-signals");
const a = theme(
  "a",
  { success: "rgb(1, 0, 0)", destructive: "rgb(3, 0, 0)", primary: "rgb(0, 1, 0)" },
  { success: "rgb(2, 0, 0)", destructive: "rgb(4, 0, 0)", primary: "rgb(0, 2, 0)" },
);
const tokens = Object.keys(signals).map((token) => `var(--${token})`);

for (const [order, css] of [
  ["after the theme", [styles, a, signalsCss]],
  ["before the theme", [signalsCss, a, styles]],
] as const) {
  test(`all four change, in a theme inside too: ${order}`, everywhere, async ({ page }) => {
    await openWith(page, ...css);
    for (const [classes, mode] of [
      ["signals-clear", "light"],
      ["dark signals-clear", "dark"],
      ["signals-clear > dark", "dark"],
      ["dark signals-clear > light", "light"],
      ["dark > signals-clear", "dark"],
      ["theme-a signals-clear", "light"],
      ["signals-clear > theme-a", "light"],
      ["dark signals-clear > theme-a", "dark"],
      ["signals-clear > theme-a > dark", "dark"],
    ] as const) {
      const all = await paintedIn(page, classes, [...tokens, ...Object.values(signalValues(mode))]);
      expect(all.slice(0, tokens.length), classes).toEqual(all.slice(tokens.length));
    }
    // What isn't a signal stays the theme's.
    expect(await paintedIn(page, "signals-clear > theme-a", ["var(--primary)"])).toEqual([
      "0 1 0 255",
    ]);
    expect(await paintedIn(page, "theme-a", ["var(--success)"])).toEqual(["1 0 0 255"]);
  });
}

test("messages, a button that deletes and the ups and downs of a chart follow", async ({
  page,
}) => {
  const scene = renderToStaticMarkup(
    h(
      "div",
      null,
      h(Alert, { variant: "success", appearance: "solid" }, "Paid"),
      h(Alert, { variant: "warning", appearance: "solid" }, "Late"),
      h(Alert, { variant: "info", appearance: "solid" }, "Note"),
      h(Alert, { variant: "error", appearance: "solid" }, "Refused"),
      h(Button, { variant: "destructive" }, "Delete"),
      // As lib/chart-marks.ts reads them.
      h("i", { style: { background: "var(--chart-up, var(--success))" } }),
      h("i", { style: { background: "var(--chart-down, var(--destructive))" } }),
    ),
  );
  for (const mode of ["light", "dark"] as const) {
    await openStyled(page, scene, { root: `${mode} signals-clear`, host: signalsCss });
    const { success, warning, info, destructive } = signalValues(mode);
    const [seen, wanted] = await page.evaluate(
      (colours) => [
        Array.from(
          document.querySelectorAll("body > div > *"),
          (part) => getComputedStyle(part).backgroundColor,
        ),
        colours.map((colour) => {
          document.body.style.color = colour ?? "";
          return getComputedStyle(document.body).color;
        }),
      ],
      [success, warning, info, destructive, destructive, success, destructive],
    );
    expect(seen, mode).toEqual(wanted);
  }
});
