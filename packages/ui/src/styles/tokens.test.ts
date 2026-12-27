import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { clampRgb, differenceCiede2000, formatCss, interpolate, rgb, wcagContrast } from "culori";
import { describe, expect, it } from "vitest";
import { defaultTheme, ownThemes, themes, wireframeTheme } from "../../test/themes.js";
import { buttonVariants } from "../lib/button-variants.js";

// jsdom replaces the global URL, which node:fs rejects, so read by directory path.
const read = (name: string) => readFileSync(join(import.meta.dirname, name), "utf8");
const css = read("tokens.css");
const themeCss = read("theme-only.css");

const modes = defaultTheme;
const greys = wireframeTheme;

/** What every theme paints by itself, where the default theme takes a mix of another colour. */
const painted = readdirSync(join(import.meta.dirname, "..", "tokens"))
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) =>
    Object.entries<{ theme?: unknown }>(JSON.parse(read(join("..", "tokens", file))).tokens),
  )
  .flatMap(([name, { theme }]) => (theme ? [name] : []));

/** Every theme in both modes, and the greys of the wireframe mode. */
const looks = [
  ...themes,
  {
    name: "the wireframe mode",
    light: { ...modes.light, ...greys.light },
    dark: { ...modes.light, ...greys.light, ...modes.dark, ...greys.dark },
  },
];

/** The five that every chart starts with. */
const chartTokens = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"] as const;

const colourTokens = [
  "background",
  "foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "primary",
  "primary-foreground",
  "secondary",
  "secondary-foreground",
  "muted",
  "muted-foreground",
  "accent",
  "accent-foreground",
  "destructive",
  "destructive-foreground",
  "border",
  "input",
  "ring",
  "success",
  "success-foreground",
  "warning",
  "warning-foreground",
  "info",
  "info-foreground",
  "glow-1",
  "glow-2",
  "glow-3",
  ...chartTokens,
] as const;

const pairs = [
  ["foreground", "background"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["muted-foreground", "background"],
  ["muted-foreground", "muted"],
  ["accent-foreground", "accent"],
  ["destructive-foreground", "destructive"],
  ["success-foreground", "success"],
  ["warning-foreground", "warning"],
  ["info-foreground", "info"],
  ["destructive", "background"],
  ["destructive", "card"],
  ["destructive", "popover"],
  ["muted-foreground", "popover"],
  ["popover-foreground", "muted"],
  ["destructive", "muted"], // a highlighted destructive item
  ["foreground", "muted"], // the default alert chip
  ["muted-foreground", "card"], // AlertDescription
] as const;

/**
 * Colours that mark out a control or its state (WCAG 1.4.11, 3:1): the focus ring, the ring on
 * a destructive button and an invalid field, a field's border, the fill of a checked control
 * and the slider, and a pressed toggle's border, on every surface they sit on. A switch's off
 * track is `input`, and its thumb is `background`; contrast is symmetric, so the `input` against
 * `background` row already holds that pair at 3:1.
 */
const nonTextPairs = [
  ...["ring", "destructive", "input", "primary"].flatMap((mark) =>
    ["background", "card", "popover"].map((surface) => [mark, surface] as const),
  ),
  ["ring", "muted"] as const, // a tab's focus ring on its list
  ["primary", "muted"] as const, // the progress fill on its track
  // chart marks on every surface a chart sits on (never muted: light chart-3 is 2.88:1 there)
  ...chartTokens.flatMap((mark) =>
    ["background", "card", "popover"].map((surface) => [mark, surface] as const),
  ),
];

/** `mark` at `alpha` over `surface`, blended in sRGB as the browser blends it. */
function blend(mark: string | undefined, alpha: number, surface: string | undefined) {
  const top = rgb(clampRgb(mark ?? ""));
  const under = rgb(clampRgb(surface ?? ""));
  if (!top || !under) throw new Error(`${mark} or ${surface} is not a colour`);
  return {
    mode: "rgb" as const,
    r: top.r * alpha + under.r * (1 - alpha),
    g: top.g * alpha + under.g * (1 - alpha),
    b: top.b * alpha + under.b * (1 - alpha),
  };
}

describe.each(looks)("$name", ({ light, dark }) => {
  const modes = { light, dark };

  it.each(pairs)("%s on %s meets 4.5:1 in light and dark", (fg, bg) => {
    for (const [mode, tokens] of Object.entries(modes)) {
      const ratio = wcagContrast(tokens[fg] ?? "", tokens[bg] ?? "");
      expect(ratio, `${fg} on ${bg} in ${mode} mode`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(nonTextPairs)("%s against %s meets 3:1 in light and dark", (mark, surface) => {
    for (const [mode, tokens] of Object.entries(modes)) {
      const ratio = wcagContrast(tokens[mark] ?? "", tokens[surface] ?? "");
      expect(ratio, `${mark} against ${surface} in ${mode} mode`).toBeGreaterThanOrEqual(3);
    }
  });

  it("the still indeterminate progress fill keeps 3:1 against its track and its surfaces", () => {
    const source = readFileSync(
      join(import.meta.dirname, "..", "components", "ui", "progress.tsx"),
      "utf8",
    );
    const percent = /motion-reduce:data-indeterminate:opacity-(\d+)/.exec(source)?.[1];
    if (!percent) throw new Error("progress.tsx sets no opacity for the still indeterminate fill");
    const alpha = Number(percent) / 100;
    for (const [mode, tokens] of Object.entries(modes)) {
      // The fill is primary at `alpha` over the track.
      const still = blend(tokens.primary, alpha, tokens.muted);
      for (const surface of ["muted", "background", "card"] as const) {
        const ratio = wcagContrast(still, tokens[surface] ?? "");
        expect(ratio, `the still fill against ${surface} in ${mode} mode`).toBeGreaterThanOrEqual(
          3,
        );
      }
    }
  });

  it("a toggle's text keeps 4.5:1 on its pressed fills, and its border 3:1", () => {
    const source = readFileSync(
      join(import.meta.dirname, "..", "components", "ui", "toggle.tsx"),
      "utf8",
    );
    // At rest, under the pointer and held down.
    const percents = [...source.matchAll(/bg-primary\/(\d+)/g)].map((match) => Number(match[1]));
    expect(percents, "the bg-primary/<n> classes in toggle.tsx").toHaveLength(3);
    for (const [mode, tokens] of Object.entries(modes)) {
      for (const surface of ["background", "card", "popover"] as const) {
        for (const percent of percents) {
          const fill = blend(tokens.primary, percent / 100, tokens[surface]);
          const where = `the ${percent}% fill over ${surface} in ${mode} mode`;
          const text = wcagContrast(tokens.foreground ?? "", fill);
          expect(text, `foreground on ${where}`).toBeGreaterThanOrEqual(4.5);
          const edge = wcagContrast(tokens.primary ?? "", fill);
          expect(edge, `primary against ${where}`).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });

  it("a toggle's text keeps 4.5:1 while an unpressed one is held down", () => {
    const source = readFileSync(
      join(import.meta.dirname, "..", "components", "ui", "toggle.tsx"),
      "utf8",
    );
    const mix = /active:bg-\[color-mix\(in_oklab,var\(--muted\)_(\d+)%,var\(--foreground\)\)\]/;
    const percent = mix.exec(source)?.[1];
    if (!percent) throw new Error("toggle.tsx has no active: mix of muted and foreground");
    for (const [mode, tokens] of Object.entries(modes)) {
      const fill = interpolate(
        [tokens.muted ?? "", tokens.foreground ?? ""],
        "oklab",
      )(1 - Number(percent) / 100);
      const ratio = wcagContrast(tokens.foreground ?? "", fill);
      expect(ratio, `foreground on the held fill in ${mode} mode`).toBeGreaterThanOrEqual(4.5);
    }
  });

  // Button's fills at rest, under a pointer, and under a press, which lays the text colour over
  // either: a finger presses a button that was at rest. A theme may say the fills of the last two itself.
  it.each([
    ["default", "primary", "primary-foreground"],
    ["destructive", "destructive", "destructive-foreground"],
    ["secondary", "secondary", "secondary-foreground"],
    ["outline", "background", "foreground"],
    ["ghost", undefined, "foreground"],
    ["link", undefined, "primary"],
    ["link", undefined, "primary", "icon"],
  ] as const)("the %s button's press shows, its label at 4.5:1", (variant, fill, label, size?) => {
    const classes = buttonVariants({ variant, size });
    const press = /:active:inset-shadow-\[[\d_]+px_--theme\(--color-foreground\/(\d+)%\)\]/.exec(
      classes,
    );
    if (!press) throw new Error(`${variant} lays nothing over its fill when pressed`);
    const mix =
      /:hover:bg-\[color-mix\(in_oklab,--theme\(--color-([\w-]+)\)_(\d+)%,--theme\(--color-foreground\)\)\]/.exec(
        classes,
      );
    // The variables that a theme may set: bg-(--…,var(--primary-hover,…)), [--button-pressed:var(--primary-active)].
    const ownHover = /:hover:bg-\([^ ]*?--(\w+-hover),/.exec(classes)?.[1] ?? "";
    const ownPress = /:active:\[--button-pressed:var\(--(\w+-active)\)\]/.exec(classes)?.[1] ?? "";
    // Otherwise a name, or the one that a variable falls back to:
    // bg-(--primary-hover,color-mix(…--theme(--color-primary)_90%,transparent)), bg-(--…-fill,…)/90.
    const plain =
      /:hover:bg-(?:\([^ ]*?--theme\(--color-)?([a-z]+)(?:\)(?:_(\d+)%,transparent\))?\)+)?(?:\/(\d+))?(?: |$)/.exec(
        classes,
      );
    // A link with a label is underlined instead.
    if (!mix && !plain) expect([variant, size]).toEqual(["link", undefined]);
    for (const [mode, tokens] of Object.entries(modes)) {
      const token = (name: string) => tokens[name] ?? "";
      for (const surface of ["background", "card", "popover"] as const) {
        const rest = blend(token(fill ?? surface), 1, token(surface));
        const hover = tokens[ownHover]
          ? blend(token(ownHover), 1, token(surface))
          : mix
            ? interpolate(
                [token(mix[1] ?? ""), token("foreground")],
                "oklab",
              )(1 - Number(mix[2]) / 100)
            : plain
              ? blend(
                  token(plain[1] ?? ""),
                  Number(plain[2] ?? plain[3] ?? 100) / 100,
                  token(surface),
                )
              : rest;
        for (const [state, under] of Object.entries({ rest, hover })) {
          const held = tokens[ownPress] ?? formatCss(under);
          const pressed = blend(token("foreground"), Number(press[1]) / 100, held);
          const where = `from ${state} on ${surface} in ${mode} mode`;
          expect(wcagContrast(token(label), under), `${label} ${where}`).toBeGreaterThanOrEqual(
            4.5,
          );
          expect(
            wcagContrast(token(label), pressed),
            `${label}, pressed ${where}`,
          ).toBeGreaterThanOrEqual(4.5);
          expect(wcagContrast(under, pressed), `the press ${where}`).toBeGreaterThanOrEqual(1.15);
        }
      }
    }
  });

  it("the line round a highlighted disabled item keeps 3:1 on the popup at the item's opacity", () => {
    const source = readFileSync(join(import.meta.dirname, "..", "lib", "popup-styles.ts"), "utf8");
    const mark = /data-disabled:data-highlighted:inset-ring-([\w-]+)/.exec(source)?.[1];
    const percent = /[" ]data-disabled:opacity-(\d+)/.exec(source)?.[1];
    if (!mark || !percent) throw new Error("popup-styles.ts sets no such line or no opacity");
    for (const [mode, tokens] of Object.entries(modes)) {
      const line = blend(tokens[mark], Number(percent) / 100, tokens.popover);
      const ratio = wcagContrast(line, tokens.popover ?? "");
      expect(ratio, `${mark} at ${percent}% in ${mode} mode`).toBeGreaterThanOrEqual(3);
    }
  });

  it("chart marks keep 3:1 on the band behind the active category", () => {
    const source = readFileSync(
      join(import.meta.dirname, "..", "components", "charts", "bar-chart.tsx"),
      "utf8",
    );
    const percents = [...source.matchAll(/bg-foreground\/([\d.]+)/g)].map((match) => match[1]);
    expect(percents, "the bg-foreground/<n> classes in bar-chart.tsx").toHaveLength(1);
    const alpha = Number(percents[0]) / 100;
    for (const [mode, tokens] of Object.entries(modes)) {
      for (const surface of ["background", "card", "popover"] as const) {
        const band = blend(tokens.foreground, alpha, tokens[surface]);
        for (const mark of chartTokens) {
          const ratio = wcagContrast(tokens[mark] ?? "", band);
          expect(
            ratio,
            `${mark} on the band over ${surface} in ${mode} mode`,
          ).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });

  // The highlight is `muted` on `popover`, and for the keyboard it marks where you are. The contrast
  // ratio alone flatters two very dark colours, so the difference the eye sees is held as well.
  it("shows the highlight on a popup at least as clearly in dark mode as in light", () => {
    const difference = differenceCiede2000();
    const [light, dark] = [modes.light, modes.dark].map(({ muted = "", popover = "" }) => ({
      ratio: wcagContrast(muted, popover),
      seen: difference(muted, popover),
    }));
    if (!light || !dark) throw new Error("no modes");
    expect(dark.ratio).toBeGreaterThanOrEqual(light.ratio);
    expect(dark.seen).toBeGreaterThanOrEqual(light.seen);
  });

  // A Secondary button or badge is the stronger of the two quiet fills: a hovered Ghost button, an
  // avatar or a skeleton doesn't outshine it.
  it("shows secondary at least as clearly as muted on every surface", () => {
    for (const [mode, { secondary = "", muted = "", ...tokens }] of Object.entries(modes)) {
      for (const surface of ["background", "card", "popover"] as const) {
        const under = tokens[surface] ?? "";
        expect(wcagContrast(secondary, under), `on ${surface} in ${mode} mode`).toBeGreaterThan(
          wcagContrast(muted, under),
        );
      }
    }
  });

  // The line around a Kbd is what makes it look like a key.
  it("shows a border on muted at least as clearly in dark mode as in light", () => {
    const [light, dark] = [modes.light, modes.dark].map(({ border = "", muted = "" }) =>
      wcagContrast(border, muted),
    );
    expect(dark).toBeGreaterThanOrEqual(light ?? Number.NaN);
  });

  // An effect's light on words, as Gradient Text draws them: some of the text colour is mixed in.
  it("the lights keep 4.5:1 as words, once deepened", () => {
    for (const [mode, tokens] of Object.entries(modes)) {
      for (const [light, share] of [
        ["glow-1", 0.9],
        ["glow-2", 0.7],
      ] as const) {
        const words = interpolate(
          [tokens[light] ?? "", tokens.foreground ?? ""],
          "oklab",
        )(1 - share);
        for (const surface of ["background", "card", "muted"] as const) {
          const ratio = wcagContrast(clampRgb(words), tokens[surface] ?? "");
          expect(ratio, `${light} on ${surface} in ${mode} mode`).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });
});

describe("the default theme's file", () => {
  it("defines every token in both modes", () => {
    for (const token of colourTokens) {
      expect(modes.light[token], `--${token} in :root`).toMatch(/^oklch\(/);
      expect(modes.dark[token], `--${token} in .dark`).toMatch(/^oklch\(/);
    }
    expect(modes.light.radius).toBe("1rem");
    expect(modes.dark.radius).toBeUndefined();
  });

  // The pairs above are of tokens. The classes read theme-only.css: one wrong name there, and a label takes
  // the colour of its button.
  it("gives every colour utility the token of its own name", () => {
    const mapped = new Map(
      Array.from(themeCss.matchAll(/--color-([\w-]+):\s*([^;]+);/g), ([, name, value]) => [
        name,
        value,
      ]),
    );
    for (const name of colourTokens) expect(mapped.get(name)).toBe(`var(--${name})`);
    // One that isn't declared has its default behind the comma.
    for (const [name, value] of mapped)
      expect(value).toMatch(new RegExp(`^var\\(\\s*--${name}[,)]`));
  });

  // In dark mode both are black: a near-white veil would light the page up behind a dialog. Light
  // mode has `foreground` written out. An app that switches to dark in another way than `.dark`
  // keeps the light values, and its own `--foreground` is near-white then, or no colour at all.
  it("defines the dialog's backdrop and the popup's shadow in both modes", () => {
    const foreground = (alpha: number) => modes.light.foreground?.replace(")", ` / ${alpha})`);
    expect(modes.light.overlay).toBe(foreground(0.22));
    expect(modes.dark.overlay).toBe("oklch(0 0 0 / 0.6)");
    expect(modes.light["popup-shadow"]).toBe(`0 12px 32px ${foreground(0.2)}`);
    expect(modes.dark["popup-shadow"]).toBe("0 12px 32px oklch(0 0 0 / 0.5)");
  });

  // A `dark:` class can't say so: it may follow the system, while the tokens follow a class.
  it("says which mode it is in a number", () => {
    expect(modes.light["glow-dark"]).toBe("0");
    expect(modes.dark["glow-dark"]).toBe("1");
  });

  // shadcn's Sidebar isn't ours: only the registry's theme item colours it.
  it("leaves shadcn's sidebar tokens to the registry", () => {
    expect(css).not.toContain("--sidebar");
  });

  // Without it the browser draws white scrollbars, black date icons and pale autofill in dark mode.
  // The light line is in a layer, so that an app's own color-scheme wins over it.
  it("tells the browser which mode its own parts are in", () => {
    expect(css).toMatch(/@layer theme \{[^{]*:host,\s+:root \{\s*color-scheme: light;/);
    expect(css).toMatch(/^\.dark \{\s*color-scheme: dark;/m);
    // A light part of a dark page.
    expect(css).toMatch(/^:host\(\.dark\) \.light \{\s*color-scheme: light;/m);
    expect(css.match(/color-scheme: light;/g)).toHaveLength(2);
  });

  // `:root` matches nothing in a shadow tree. There the host element carries the tokens.
  it("sets both modes on a shadow root's host too", () => {
    expect(css).toMatch(/^ {2}:host,\s+:root \{/m);
    expect(css).toMatch(/^ {2}:host\(\.dark\),\s+\.dark \{/m);
  });

  // An app may have its own values in `@layer base`. One of ours outside a layer would beat them.
  it("sets every value in Tailwind's lowest layer, but for the wireframe mode's", () => {
    const outside = css.replace(/^@layer theme \{[\s\S]*?^\}/m, "");
    expect(outside).toContain("color-scheme: dark;");
    const greys = /^:host\((?:\.wireframe)+\),\s[^{]*\{[^}]*\}/m;
    expect(outside).toMatch(greys);
    expect(outside.replace(greys, "")).not.toMatch(/^\s*--/m);
  });
});

describe("the wireframe mode's values", () => {
  it("are greys, for every colour and in both modes", () => {
    for (const [mode, tokens] of Object.entries(greys)) {
      for (const token of colourTokens) {
        expect(tokens[token], `--${token} in ${mode} mode`).toMatch(/^oklch\([\d.]+ 0 0\)$/);
      }
    }
  });

  it("square the corners, and lay no shadow under a popup", () => {
    expect(greys.light.radius).toBe("0rem");
    expect(greys.dark.radius).toBeUndefined();
    for (const tokens of Object.values(greys)) expect(tokens["popup-shadow"]).toBe("0 0 #0000");
  });

  it("tell the five colours of a chart apart, most of all each from the next", () => {
    for (const [mode, tokens] of Object.entries(greys)) {
      const greyOf = (name: string) => Number(/[\d.]+/.exec(tokens[name] ?? "")?.[0]);
      chartTokens.forEach((name, i) => {
        chartTokens.slice(i + 1).forEach((other, k) => {
          const step = Math.abs(greyOf(name) - greyOf(other));
          const least = k === 0 ? 0.18 : 0.08;
          expect(step, `${name} and ${other} in ${mode} mode`).toBeGreaterThan(least);
        });
      });
    }
  });
});

describe.skipIf(ownThemes.length === 0).each(ownThemes)(
  "themes/$name.css",
  ({ name, sheet, light, dark }) => {
    // Its class says where it holds. Anything about a component would break with the next release.
    it("holds a comment and rules for its own class, in Tailwind's lowest layer", () => {
      expect(sheet).toMatch(/^\/\* [^*]+\*\/\n@layer theme \{\n[\s\S]+\n\}\n$/);
      const selectors = Array.from(sheet.matchAll(/^ {2}(\S.*?),?(?: \{)?$/gm), ([, each]) => each);
      const own = [`:host(.${name})`, `.${name}`];
      const allowed = [...own, ...own.map((each) => `${each} :where(.dark, .light)`)];
      expect(selectors.filter((each) => each !== "}" && !allowed.includes(each ?? ""))).toEqual([]);
    });

    // What it left out, its backdrop too, would come from a theme round it. What is declared nowhere else
    // would keep its value for day in a dark part.
    it("states all that the default theme has for each mode, and nothing else", () => {
      const all = [...Object.keys(modes.dark), ...painted].filter((token) => token !== "glow-dark");
      for (const own of [light, dark]) expect(Object.keys(own).sort()).toEqual(all.sort());
    });

    // Without this line the page has the source and shows the default's colour.
    it("takes the value of its mode for each colour it states", () => {
      for (const token of Object.keys(light)) {
        expect(sheet).toMatch(new RegExp(`^ {4}--${token}:\\s+var\\(--glowyx-if-light,`, "m"));
      }
    });

    // From a colour in any other form the shadcn CLI makes no utility classes in the app.
    it("writes every colour as oklch(…)", () => {
      for (const [mode, own] of Object.entries({ light, dark }))
        for (const token of colourTokens)
          expect(own[token], `--${token} in ${mode} mode`).toMatch(/^oklch\(/);
    });
  },
);
