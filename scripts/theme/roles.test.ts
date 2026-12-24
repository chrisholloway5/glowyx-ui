import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { differenceCiede2000, wcagContrast } from "culori";
import { compile } from "tailwindcss";
import { describe, expect, it } from "vitest";
import { everyLook, resolveColor } from "./resolve.ts";
import { loadGroups, roleDefaults } from "./tokens.ts";
import { themeOnlyCss, tokensCss } from "./write-css.ts";

/** The colours that follow others: what a tone looks like under the pointer, as a tint, as words. */

const groups = loadGroups();
const looks = everyLook(groups);

/** How different two colours look, for tints that are as light as the page. */
const seen = differenceCiede2000();

describe.each(looks)("in $name", ({ values }) => {
  const of = (name: string, surface = "card") => {
    const color = resolveColor(`var(--${name})`, values);
    const [, alpha] = / \/ ([\d.]+)\)$/.exec(color) ?? [];
    if (!alpha) return color;
    const solid = color.replace(/ \/ .*/, ")");
    return resolveColor(
      `color-mix(in srgb, ${solid} ${Number(alpha) * 100}%, var(--${surface}))`,
      values,
    );
  };

  // Their contrast with the label is in contrast.test.ts, by the lists in src/tokens.
  it.each(["primary", "accent", "success", "warning", "info", "destructive", "secondary", "muted"])(
    "%s shows a press, and changes under the pointer",
    (tone) => {
      expect(wcagContrast(of(tone), of(`${tone}-active`))).toBeGreaterThanOrEqual(1.05);
      expect(of(`${tone}-hover`)).not.toBe(of(tone));
    },
  );

  it("a tint shows on the page, and more under the pointer", () => {
    for (const tone of ["primary", "accent", "success", "warning", "info", "destructive"]) {
      const [rest, hover] = [of(`${tone}-soft`), of(`${tone}-soft-hover`)].map((tint) =>
        seen(tint, of("background")),
      );
      expect(rest, tone).toBeGreaterThan(0.9);
      expect(hover, tone).toBeGreaterThan(rest ?? 0);
    }
  });
});

/** What Tailwind makes of these classes with the package's theme. */
async function classesOf(...names: string[]): Promise<string> {
  const { build } = await compile('@import "tailwindcss"; @import "theme";', {
    loadStylesheet: async (id, base) => ({
      base,
      path: id,
      content:
        id === "theme"
          ? themeOnlyCss(groups).replace(/@(?:import|source)[^;]+;/g, "")
          : readFileSync(createRequire(import.meta.url).resolve("tailwindcss/index.css"), "utf8"),
    }),
  });
  return build(names).replace(/^[\s\S]*@layer utilities;?/, "");
}

describe("the classes of the roles", () => {
  it("have the default with them, for nobody declares it", async () => {
    const css = await classesOf("bg-primary-soft", "text-link-hover");
    expect(css).toContain(
      "background-color: var(--primary-soft, color-mix(in oklab, var(--primary) 12%, var(--background)))",
    );
    expect(css).toContain(
      "color: var(--link-hover, var(--primary-text, color-mix(in oklab, var(--primary) 70%, var(--foreground))))",
    );
  });

  // `text-link` may be a class of the app, and `text-code` its size: Tailwind takes a colour of that name first.
  it("have no plain word for a name, but the one shadcn/ui gives its sidebar", () => {
    const [core, ...others] = groups;
    expect(core?.id).toBe("core");
    const plain = others
      .flatMap(({ tokens }) => tokens)
      .filter(({ name, type, utility }) => type === "color" && utility !== false && !/-/.test(name))
      .map(({ name }) => name);
    expect(plain).toEqual(["sidebar"]);
    // Neither in the package nor for whoever copies a piece.
    expect(themeOnlyCss(groups)).not.toMatch(/--color-(?:link|code):/);
    expect(Object.keys(roleDefaults(groups))).not.toContain("code");
  });

  it("write nothing for what nobody uses", async () => {
    expect(await classesOf("bg-primary")).not.toMatch(/soft|--color-/);
    const tokens = tokensCss(groups).replace(/\/\*[\s\S]*?\*\//g, "");
    expect(tokens).not.toMatch(/--(?:[\w-]+-soft|link|surface|code|sidebar)[\w-]*:/);
  });
});

describe("what a theme paints by itself", () => {
  const painted = groups.flatMap(({ tokens }) => tokens).filter(({ theme }) => theme);

  // An app that gives --primary its own colour, and no more, has to keep the hover of that colour.
  it("has no value in the default theme, so its default follows the colour that an app sets", () => {
    expect(painted.map(({ name }) => name)).toEqual([
      "primary-hover",
      "primary-active",
      "destructive-hover",
      "destructive-active",
    ]);
    const css = tokensCss(groups);
    for (const { name, derives } of painted) {
      expect(css).toContain(
        `--${name}: var(--glowyx-if-light, var(--glowyx-light-${name})) var(--glowyx-if-dark, var(--glowyx-dark-${name}));`,
      );
      expect(css).toContain(`--${name}: initial;`);
      expect(derives).toContain(`var(--${name.split("-")[0]})`);
    }
  });

  it("begins, in a new theme, with a hover and a press that show and keep the label", () => {
    const { light, dark } = everyMode();
    for (const { name, theme } of painted) {
      const tone = name.split("-")[0] ?? "";
      const step = name.endsWith("active") ? 1.28 : 1.1;
      [light, dark].forEach((values, i) => {
        const fill = theme?.[i] ?? "";
        expect(wcagContrast(fill, values[tone] ?? ""), name).toBeGreaterThanOrEqual(step);
        expect(wcagContrast(fill, values[`${tone}-foreground`] ?? ""), name).toBeGreaterThanOrEqual(
          4.5,
        );
      });
    }
  });

  const everyMode = () => {
    const [light, dark] = looks;
    if (!light || !dark) throw new Error("no looks");
    return { light: light.values, dark: dark.values };
  };
});
