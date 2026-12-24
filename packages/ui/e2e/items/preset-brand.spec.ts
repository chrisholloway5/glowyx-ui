import { expect, test } from "@playwright/test";
import { Button, Checkbox, Link, Progress, Switch } from "glowyx-ui";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { brands, brandValues } from "../../../../scripts/theme/presets/brand.ts";
import { openWith, paintedIn, sheetOf, styles, theme } from "./colour-classes.js";
import { openStyled } from "./styled-page.js";

const everywhere = { tag: "@engines" };
const brandCss = sheetOf("preset-brand");
const a = theme("a", { primary: "rgb(1, 0, 0)" }, { primary: "rgb(2, 0, 0)" });

/** "teal light" → its fill. */
const fillOf = (name: string) => {
  const [brand = "", mode] = name.split(" ");
  const found = brands[brand];
  if (!found || (mode !== "light" && mode !== "dark")) throw new Error(`No brand ${name}`);
  return brandValues(found, mode).primary;
};

for (const [order, css] of [
  ["after the theme", [styles, a, brandCss]],
  ["before the theme", [brandCss, a, styles]],
] as const) {
  test(`the nearest brand or theme wins: ${order}`, everywhere, async ({ page }) => {
    await openWith(page, ...css);
    const [day, night] = ["rgb(1, 0, 0)", "rgb(2, 0, 0)"];
    for (const [classes, expected] of [
      ["brand-teal", fillOf("teal light")],
      ["dark brand-teal", fillOf("teal dark")],
      ["brand-teal > dark", fillOf("teal dark")],
      ["dark > brand-teal > light", fillOf("teal light")],
      ["brand-teal > brand-lime", fillOf("lime light")],
      ["brand-teal > brand-lime > dark > brand-teal", fillOf("teal dark")],
      // On one element the brand wins, one further inside keeps its own.
      ["theme-a brand-teal", fillOf("teal light")],
      ["theme-a > dark brand-teal", fillOf("teal dark")],
      ["brand-teal > theme-a", day],
      ["dark brand-teal > theme-a", night],
      // An app's own class that begins the same way.
      ["theme-a > brand-logo", day],
    ] as const) {
      const [primary, base, wanted] = await paintedIn(page, classes, [
        "var(--primary)",
        "var(--glowyx-base-primary)",
        expected,
      ]);
      expect([primary, base], classes).toEqual([wanted, wanted]);
    }
  });
}

test("an app's own main colour gives way if it stands in the layer of the themes", async ({
  page,
}) => {
  const own = ":root { --glowyx-light-primary: rgb(0, 0, 1); --glowyx-dark-primary: rgb(0, 0, 2) }";
  await openWith(page, styles, brandCss, `@layer theme { ${own} }`);
  for (const [classes, expected] of [
    ["", "rgb(0, 0, 1)"],
    [" > dark", "rgb(0, 0, 2)"],
    ["brand-teal > dark", fillOf("teal dark")],
  ] as const) {
    const [primary, wanted] = await paintedIn(page, classes, ["var(--primary)", expected]);
    expect(primary, classes).toBe(wanted);
  }
});

const parts = renderToStaticMarkup(
  h(
    "div",
    null,
    h(Button, { id: "button" }, "Send"),
    h(Link, { href: "#terms", id: "link" }, "Terms"),
    h(Switch, { defaultChecked: true, id: "switch", "aria-label": "On" }),
    h(Checkbox, { defaultChecked: true, id: "checkbox", "aria-label": "Yes" }),
    h(Progress, { value: 50, "aria-label": "Done" }),
    h(Button, { id: "danger", variant: "destructive" }, "Delete"),
  ),
);

test("buttons, links, switches and the focus ring follow, danger doesn't", async ({ page }) => {
  for (const mode of ["light", "dark"] as const) {
    const looks = [];
    for (const brand of ["", "brand-lime"]) {
      await openStyled(page, parts, { root: `${mode} ${brand}`, host: brandCss });
      await page.locator("#button").focus();
      looks.push(
        await page.evaluate(
          (fill) => {
            const seen = (selector: string) =>
              getComputedStyle(document.querySelector(selector) as Element);
            document.body.style.color = fill;
            return {
              fill: getComputedStyle(document.body).color,
              button: seen("#button").backgroundColor,
              link: seen("#link").color,
              switch: seen("[data-slot=switch]").backgroundColor,
              checkbox: seen("[data-slot=checkbox]").backgroundColor,
              progress: seen("[data-slot=progress-indicator]").backgroundColor,
              ring: seen("#button").boxShadow,
              danger: seen("#danger").backgroundColor,
            };
          },
          fillOf(`lime ${mode}`),
        ),
      );
    }
    const [own, lime] = looks;
    if (!own || !lime) throw new Error("Nothing was looked at");
    const { fill, ring, danger, ...rest } = lime;
    expect(rest, mode).toEqual({
      button: fill,
      link: fill,
      switch: fill,
      checkbox: fill,
      progress: fill,
    });
    expect(ring, mode).toContain(fill);
    expect(own.button, mode).not.toBe(fill);
    expect(danger, mode).toBe(own.danger);
  }
});
