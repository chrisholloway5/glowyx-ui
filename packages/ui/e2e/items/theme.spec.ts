import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { ladder, themed, themeRule } from "../../../../scripts/theme/write-css.ts";

/**
 * How the modes and themes nest: which values an element gets from the classes round it. The nearest theme
 * and the nearest mode win, in whatever order they stand and in whatever order their files are imported.
 */

const everywhere = { tag: "@engines" };
const source = readFileSync(join(import.meta.dirname, "../../src/styles/tokens.css"), "utf8");
const built = readFileSync(join(import.meta.dirname, "../../dist/styles.css"), "utf8");

/** A theme with one colour of its own by day and one by night, as a theme's file writes it. */
const theme = (name: string, light: string, dark: string) =>
  `@layer theme { ${themeRule(name, { light: { primary: light }, dark: { primary: dark } })} }`;
const a = theme("a", "rgb(1, 0, 0)", "rgb(2, 0, 0)");
const b = theme("b", "rgb(0, 1, 0)", "rgb(0, 2, 0)");

/** Each element's classes from the outside in, and what the last one gets. */
const nestings: readonly (readonly [classes: string, expected: string])[] = [
  ["", "light"],
  ["dark", "dark"],
  ["light", "light"],
  ["dark > light", "light"],
  ["dark > light > dark", "dark"],
  ["dark > light > dark > light", "light"],
  ["theme-a", "a light"],
  ["dark > theme-a", "a dark"],
  ["theme-a > dark", "a dark"],
  ["theme-a > dark > light", "a light"],
  ["dark > theme-a > light", "a light"],
  ["dark > theme-a > theme-b", "b dark"],
  ["dark > theme-a > theme-b > light > dark", "b dark"],
  ["theme-a > dark > theme-b > light", "b light"],
  ["dark theme-a", "a dark"],
  ["dark > light theme-a", "a light"],
  ["theme-a > dark theme-b > light", "b light"],
  ["theme-b > light", "b light"],
  ["wireframe > dark > light", "wireframe light"],
  ["dark > wireframe > theme-a", "wireframe dark"],
  ["theme-a wireframe > light", "wireframe light"],
  ["wireframe > theme-a dark > theme-b", "wireframe dark"],
];

const colours: Readonly<Record<string, string>> = {
  light: "oklch(0.5 0.22 265)",
  dark: "oklch(0.7 0.16 265)",
  "a light": "rgb(1, 0, 0)",
  "a dark": "rgb(2, 0, 0)",
  "b light": "rgb(0, 1, 0)",
  "b dark": "rgb(0, 2, 0)",
  "wireframe light": "oklch(0.42 0 0)",
  "wireframe dark": "oklch(0.74 0 0)",
};

const last = '<i id="last" style="color: var(--primary); opacity: var(--glow-dark)"></i>';
const nest = (classes: readonly string[]) =>
  classes.reduceRight((inside, name) => `<div class="${name}">${inside}</div>`, last);

/** The colour, the mode in a number and the scheme of the element called "last". */
const seen = (page: Page, root = "document") =>
  page.evaluate((where) => {
    const tree = where === "document" ? document : document.querySelector(where)?.shadowRoot;
    const { color, opacity, colorScheme } = getComputedStyle(
      tree?.querySelector("#last") as Element,
    );
    return { color, opacity, colorScheme };
  }, root);

const expected = (name: string) => {
  const mode = name.endsWith("dark") ? "dark" : "light";
  return { color: colours[name], opacity: mode === "dark" ? "1" : "0", colorScheme: mode };
};

for (const [order, css] of [
  ["themes after ours", [source, a, b]],
  ["themes before ours, in the other order", [b, a, source]],
  ["the prebuilt styles", [built, a, b]],
] as const) {
  test(`the nearest theme and mode win: ${order}`, everywhere, async ({ page }) => {
    // One element after another in one page, for a page takes longer than all of them.
    await page.setContent(
      `<!doctype html><html><head>${css.map((each) => `<style>${each}</style>`).join("")}</head><body></body></html>`,
    );
    for (const [classes, name] of nestings) {
      const [html = "", ...inside] = classes.split(" > ");
      await page.evaluate(
        ([onHtml = "", body = ""]) => {
          document.documentElement.className = onHtml;
          document.body.innerHTML = body;
        },
        [html, nest(inside)],
      );
      expect(await seen(page), classes).toEqual(expected(name));
    }
  });
}

test("does the same in a shadow root, on its host and inside", everywhere, async ({ page }) => {
  for (const [host, inside, name] of [
    ["", [], "light"],
    ["dark", [], "dark"],
    ["dark", ["light"], "light"],
    ["dark", ["light", "dark"], "dark"],
    ["theme-a dark", [], "a dark"],
    ["theme-a dark", ["light"], "a light"],
    ["dark", ["theme-a", "theme-b", "light"], "b light"],
    ["wireframe dark", ["theme-a", "light"], "wireframe light"],
  ] as const) {
    await page.setContent(
      `<div id="host" class="${host}"><template shadowrootmode="open"><style>${source}${a}${b}</style>${nest(inside)}</template></div>`,
    );
    expect(await seen(page, "#host"), `${host} round ${inside}`).toEqual(expected(name));
  }
});

// A web component with styles.css inside, on a page that has a theme.
test(
  "a shadow root takes the page's theme, and the mode of its own host",
  everywhere,
  async ({ page }) => {
    for (const [html, host, name] of [
      ["theme-a", "", "a light"],
      ["theme-a dark", "", "a light"],
      ["theme-a dark", "dark", "a dark"],
      ["theme-a", "theme-b dark", "b dark"],
    ] as const) {
      await page.setContent(
        `<!doctype html><html class="${html}"><style>${source}${a}</style><body><div id="host" class="${host}"><template shadowrootmode="open"><style>${source}${b}</style>${last}</template></div></body></html>`,
      );
      expect(await seen(page, "#host"), `${html} round ${host}`).toEqual(expected(name));
    }
  },
);

test("an app's own colours win for the page, and a theme inside", everywhere, async ({ page }) => {
  const own = ":root { --primary: rgb(0, 0, 1) } .dark { --primary: rgb(0, 0, 2) }";
  for (const css of [`${source}${a}${own}`, `${source}${a}@layer base { ${own} }`]) {
    for (const [classes, color] of [
      ["", "rgb(0, 0, 1)"],
      ["dark", "rgb(0, 0, 2)"],
      ["light", "rgb(0, 0, 1)"],
      [" > dark", "rgb(0, 0, 2)"],
      ["dark > theme-a", "rgb(2, 0, 0)"],
      // What a section in the brand's colour reads.
      [" > base", "rgb(0, 0, 1)"],
      ["dark > base", "rgb(0, 0, 2)"],
      ["dark > theme-a > base", "rgb(2, 0, 0)"],
    ] as const) {
      const [html = "", ...inside] = classes.split(" > ");
      await page.setContent(
        `<!doctype html><html class="${html}"><style>${css} .base { --primary: var(--glowyx-base-primary) }</style><body>${nest(inside)}</body></html>`,
      );
      expect((await seen(page)).color, classes).toBe(color);
    }
  }
});

test("sources on :root colour every mode, each its own", everywhere, async ({ page }) => {
  const sources =
    ":root { --glowyx-light-primary: rgb(0, 0, 1); --glowyx-dark-primary: rgb(0, 0, 2) }";
  for (const [classes, color] of [
    ["", "rgb(0, 0, 1)"],
    ["dark", "rgb(0, 0, 2)"],
    ["dark > light", "rgb(0, 0, 1)"],
  ] as const) {
    const [html = "", ...inside] = classes.split(" > ");
    await page.setContent(
      `<!doctype html><html class="${html}"><style>${sources}${source}</style><body>${nest(inside)}</body></html>`,
    );
    expect((await seen(page)).color, classes).toBe(color);
  }
});

// The others come with files of their own. Whatever they set, who wins is said here.
test(
  "on one element the ladder decides, not the order of the files",
  everywhere,
  async ({ page }) => {
    const steps = ["brand", "night", "contrast"] as const;
    const rules = steps.map((step, at) => {
      const names = `.${step}-x`.repeat(ladder[step]);
      const [light, dark] = [`rgb(${at + 10}, 0, 0)`, `rgb(${at + 20}, 0, 0)`];
      return `@layer theme { ${names} { --glowyx-light-primary: ${light}; --glowyx-dark-primary: ${dark}; --primary: ${themed("primary")} } }`;
    });
    for (const css of [
      [source, a, ...rules],
      [...rules.reverse(), a, source],
    ]) {
      for (const [classes, color] of [
        ["theme-a brand-x", "rgb(10, 0, 0)"],
        ["theme-a brand-x night-x", "rgb(11, 0, 0)"],
        ["theme-a brand-x night-x contrast-x", "rgb(12, 0, 0)"],
        ["theme-a brand-x night-x contrast-x wireframe", colours["wireframe light"]],
        ["theme-a brand-x night-x contrast-x dark", "rgb(22, 0, 0)"],
        // A theme further inside has colours of its own again, and a mode keeps the brand's.
        ["brand-x > theme-a", "rgb(1, 0, 0)"],
        ["brand-x > dark", "rgb(20, 0, 0)"],
        ["wireframe > brand-x", colours["wireframe light"]],
      ] as const) {
        await page.setContent(`<style>${css.join("")}</style>${nest(classes.split(" > "))}`);
        expect((await seen(page)).color, classes).toBe(color);
      }
    }
  },
);

test(
  "a script reads each variable as a value, and none has more than one",
  everywhere,
  async ({ page }) => {
    await page.setContent(
      `<!doctype html><html><style>${source}${a}</style><body>${nest(["theme-a"])}</body></html>`,
    );
    const read = (selector: string, name: string) =>
      page.evaluate(
        ([where = "", what = ""]) =>
          getComputedStyle(document.querySelector(where) as Element).getPropertyValue(what),
        [selector, name],
      );
    expect(await read("html", "--primary")).toBe("oklch(0.5 0.22 265)");
    expect(await read("html", "--popup-shadow")).toBe("0 12px 32px oklch(0.18 0.02 265 / 0.2)");
    expect((await read("#last", "--primary")).trim()).toBe("rgb(1, 0, 0)");
  },
);

test("a light part keeps the corners of the theme round it", everywhere, async ({ page }) => {
  await page.setContent(
    `<!doctype html><html class="dark"><style>${source} .theme-round { --radius: 2rem }</style><body>
      <div class="theme-round"><div class="light"><i id="last" style="border-radius: var(--radius)"></i></div></div></body></html>`,
  );
  const corner = page.locator("#last").evaluate((el) => getComputedStyle(el).borderRadius);
  expect(await corner).toBe("32px");
});
