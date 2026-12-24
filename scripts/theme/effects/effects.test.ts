import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { converter, parse } from "culori";
import { transform } from "lightningcss";
import type * as Tailwind from "tailwindcss";
import { describe, expect, it } from "vitest";
import { checkPair } from "../../../packages/ui/src/lib/contrast-check.ts";
import { repo } from "../../items/load.ts";
import { looksOf, resolveColor } from "../resolve.ts";
import { loadGroups } from "../tokens.ts";
import { type Gradient, gradients, offBy, placesOf, points, runOf } from "./gradients.ts";
import { shadowNames } from "./shadows.ts";
import { plainCss, type Styles, tailwindCss } from "./sheet.ts";
import { classesOf, sheets } from "./sheets.ts";
import { effectFiles } from "./write.ts";

const { compile } = createRequire(import.meta.url)("tailwindcss") as typeof Tailwind;

const groups = loadGroups();
const themes = join(repo, "packages/ui/src/themes");
/** Every theme in both modes, and the wireframe mode. */
const looks = looksOf(
  groups,
  Object.fromEntries(
    readdirSync(themes)
      .filter((file) => /^theme-[\w-]+\.css$/.test(file))
      .map((file) => [file, readFileSync(join(themes, file), "utf8")]),
  ),
).map((look) => ({
  ...look,
  values: {
    ...look.values,
    "glow-dark": look.mode === "dark" ? "1" : "0",
    // As the file of the shadows says.
    ...(look.name.includes("wireframe") && { "glowyx-shadow-strength": "0" }),
  },
}));

const sheetOf = (id: string) => {
  const sheet = sheets[id]?.();
  if (!sheet) throw new Error(`No file is called ${id}`);
  return sheet;
};
const text = (body: Styles | undefined, name: string) => String(body?.[name] ?? "");

/** What Tailwind writes for an app that uses these classes, without nesting. */
async function used(id: string, ...classes: string[]): Promise<string> {
  const compiler = await compile(
    `@theme { --breakpoint-sm: 40rem }\n@tailwind utilities;\n${tailwindCss(sheetOf(id))}`,
  );
  return plain(compiler.build(classes));
}
const plain = (css: string) =>
  transform({
    filename: "used.css",
    code: Buffer.from(css),
    minify: true,
    targets: { chrome: 111 << 16 },
  }).code.toString();

describe("the files of ready styles", () => {
  it("are as the lists have them: node scripts/theme/effects/write.ts", () => {
    for (const [path, css] of effectFiles()) {
      expect(existsSync(join(repo, path)), path).toBe(true);
      expect(readFileSync(join(repo, path), "utf8") === css, path).toBe(true);
    }
  });

  it("name every class once, and none that `cn` would take for a colour", () => {
    const all = Object.keys(sheets).flatMap(classesOf);
    expect(new Set(all).size).toBe(all.length);
    expect(all.filter((name) => /^(?:bg|text|border|from|to|via)-/.test(name))).toEqual([]);
  });

  it("give an app with Tailwind only the classes it uses", async () => {
    const css = await used("effect-shadows", "shadow-soft-2");
    expect(css).toContain(".shadow-soft-2.shadow-soft-2{");
    for (const name of classesOf("effect-shadows")) {
      if (name !== "shadow-soft-2") expect(css, name).not.toContain(`.${name}`);
    }
  });

  it("take what Tailwind puts before a class", async () => {
    const css = await used(
      "effect-shadows",
      "hover:shadow-deep-4",
      "dark:shadow-crisp-2",
      "sm:shadow-hard-1",
    );
    expect(css).toMatch(
      /\.hover\\:shadow-deep-4\.hover\\:shadow-deep-4:hover|\.hover\\:shadow-deep-4:hover\.hover/,
    );
    expect(css).toContain("dark\\:shadow-crisp-2.dark\\:shadow-crisp-2");
    expect(css).toMatch(/@media[^{]*width[^{]*\{\.sm\\:shadow-hard-1/);
  });

  it.each(Object.keys(sheets))("have a plain one of %s, with nothing of Tailwind's own", (id) => {
    const css = plainCss(sheetOf(id));
    expect(css).not.toMatch(/@utility|@apply|--theme\(|--spacing|&/);
    for (const name of classesOf(id)) expect(css, name).toContain(`.${name}.${name}`);
  });

  it.each(Object.keys(sheets))("have a plain one of %s that older browsers read too", (id) => {
    const css = plainCss(sheetOf(id));
    // The language says nothing about the direction: `lang="ar" dir="ltr"` is a transcription.
    expect(css).not.toContain(":lang(");
    // Chrome before 120 knows other words for a mask. Without one the line would hide the box.
    const old = css.match(/-webkit-mask[\w-]*:[^;}]*/g) ?? [];
    expect(old.filter((mask) => /\b(?:exclude|intersect|add)\b/.test(mask))).toEqual([]);
    expect(old.length > 0).toBe(id === "effect-lines");
  });

  it("print every line, though a browser leaves backgrounds out on paper", () => {
    for (const [name, body] of Object.entries(sheetOf("effect-lines").classes)) {
      const drawn = name.startsWith("rule-")
        ? [body]
        : [body["&::before"], body["&::after"]].filter((part) => part !== undefined);
      expect(drawn.length, name).toBeGreaterThan(0);
      for (const part of drawn) {
        expect(text(part as Styles, "print-color-adjust"), name).toBe("exact");
      }
    }
  });

  it("bring their text for paper, where a browser leaves fills out", () => {
    const { classes } = sheetOf("effect-gradients");
    for (const [name, [, , , on]] of Object.entries(gradients)) {
      const exact = text(classes[`gradient-${name}`], "print-color-adjust");
      expect(exact, name).toBe(on === "paper" ? "exact" : "");
    }
  });
});

/** The colours that a shadow is drawn in, each with how strong it is, in one look. */
function coloursIn(value: string, values: Readonly<Record<string, string>>) {
  const found: string[] = [];
  for (let at = value.indexOf("color-mix("); at >= 0; ) {
    let depth = 0;
    let end = at;
    do {
      if (value[end] === "(") depth += 1;
      if (value[end] === ")") depth -= 1;
      end += 1;
    } while (depth > 0 || !value.slice(at, end).includes("("));
    found.push(value.slice(at, end));
    at = value.indexOf("color-mix(", end);
  }
  return found.map((colour) => parse(resolveColor(colour, values)));
}

const lightness = converter("oklab");

describe("the shadows", () => {
  const { classes } = sheetOf("effect-shadows");
  const shadowOf = (name: string) => text(classes[name], "--tw-shadow");

  it("are forty-eight, no two alike", () => {
    expect(shadowNames).toHaveLength(48);
    expect(new Set(shadowNames.map(shadowOf)).size).toBe(48);
    expect(shadowNames.every(shadowOf)).toBe(true);
  });

  // The hard ones are a drawn shape, in the colour of the text.
  it.each(looks)("are never lighter than what they fall on in $name", ({ values }) => {
    const page = lightness(parse(resolveColor("var(--background)", values)))?.l ?? 0;
    for (const name of shadowNames.filter((each) => !each.includes("-hard-"))) {
      for (const colour of coloursIn(shadowOf(name), values)) {
        if (colour && (colour.alpha ?? 1) > 0) {
          expect(lightness(colour)?.l, name).toBeLessThanOrEqual(page + 0.001);
        }
      }
    }
  });

  it("are gone at strength 0, and still a list that a browser takes", () => {
    for (const look of looks) {
      const values = { ...look.values, "glowyx-shadow-strength": "0" };
      for (const name of shadowNames.filter((each) => !each.includes("-hard-"))) {
        const colours = coloursIn(shadowOf(name), values);
        expect(colours.length, name).toBeGreaterThan(0);
        for (const colour of colours) expect(colour?.alpha, name).toBe(0);
      }
    }
  });
});

describe("the gradients", () => {
  const list = Object.entries(gradients);
  const inks = { ink: "oklch(0.17 0 0)", paper: "oklch(1 0 0)" };
  const colourAt = (gradient: Gradient, at: number) => {
    const { l, c, h = 0 } = runOf(gradient)(at);
    return `oklch(${l} ${c} ${h})`;
  };
  const reads = (gradient: Gradient, ink: string) =>
    points.every((at) => checkPair(ink, colourAt(gradient, at), "text").ratio >= 4.5);

  it("are seventy-two: 34 for near-black, 7 for white, 31 for neither", () => {
    const count = (on: string) => list.filter(([, gradient]) => gradient[3] === on).length;
    expect([list.length, count("ink"), count("paper"), count("none")]).toEqual([72, 34, 7, 31]);
  });

  it.each(list)("%s has the text colour that reads along the whole run", (_, gradient) => {
    if (gradient[3] !== "none") {
      expect(reads(gradient, inks[gradient[3]])).toBe(true);
      return;
    }
    expect(reads(gradient, inks.ink) || reads(gradient, inks.paper)).toBe(false);
  });

  it.each(list)("%s looks the same to a browser that mixes in sRGB", (_, gradient) => {
    const places = placesOf(gradient);
    expect(offBy(gradient, places, "rgb").far).toBeLessThan(3);
    expect(offBy(gradient, places, "oklab").far).toBeLessThan(3);
  });

  it("don't go grey on the way, but for the few that are pale there on purpose", () => {
    const meant = new Set(["thistle", "prism", "soap-film", "opal"]);
    const chroma = (stop: string) => Number(stop.split(" ")[1]);
    for (const [name, gradient] of list.filter(([name]) => !meant.has(name))) {
      const [from, middle, to] = gradient;
      for (const at of points) {
        const [one, two] = at <= 0.55 ? [from, middle] : [middle, to];
        const least = Math.min(chroma(one), chroma(two)) * 0.6;
        expect(runOf(gradient)(at).c, `${name} at ${at}`).toBeGreaterThanOrEqual(least - 0.001);
      }
    }
  });
});

describe("the frosted surfaces", () => {
  const { classes } = sheetOf("effect-glass");
  /** What a pane becomes inside another. */
  const tintsInside = ["glass-thin-card", "glass-thin-primary"].map((name) => {
    const nested = Object.entries(classes[name] ?? {}).filter(([key]) => key.endsWith(") &"));
    return text(nested.at(-1)?.[1] as Styles, "background-color");
  });

  it("are a tint inside another", () => {
    expect(tintsInside.every((tint) => tint.startsWith("color-mix("))).toBe(true);
  });

  it.each(looks)("keep 4.5:1 for their text over black and white in $name", ({ values }) => {
    for (const [name, body] of Object.entries(classes)) {
      const own = text(body, "color") || text(body[":where(&)"] as Styles, "color");
      const ink = resolveColor(own, values);
      const { alpha = 1, ...solid } = parse(
        resolveColor(text(body, "background-color"), values),
      ) ?? {
        mode: "rgb" as const,
        r: 0,
        g: 0,
        b: 0,
      };
      const top = converter("rgb")(solid);
      for (const below of [0, 1]) {
        const mixed = [top.r, top.g, top.b].map((channel) =>
          Math.round((channel * alpha + below * (1 - alpha)) * 255),
        );
        const { ratio } = checkPair(ink, `rgb(${mixed.join(" ")})`, "text");
        for (const inner of name.endsWith("-card") || name.endsWith("-primary")
          ? tintsInside
          : []) {
          const film = parse(resolveColor(inner, values));
          const { r, g, b } = converter("rgb")(film) ?? { r: 0, g: 0, b: 0 };
          const { alpha: share = 1 } = film ?? {};
          const both = [r, g, b].map((channel, at) =>
            Math.round(channel * share * 255 + (mixed[at] ?? 0) * (1 - share)),
          );
          const inside = checkPair(ink, `rgb(${both.join(" ")})`, "text").ratio;
          expect(inside, `${inner} in ${name} over ${below}`).toBeGreaterThanOrEqual(4.5);
        }
        expect(ratio, `${name} over ${below ? "white" : "black"}`).toBeGreaterThanOrEqual(4.5);
        // As its docs promise.
        if (name !== "glass-thick-card") continue;
        const muted = resolveColor("var(--muted-foreground)", values);
        expect(checkPair(muted, `rgb(${mixed.join(" ")})`, "text").ratio).toBeGreaterThanOrEqual(
          4.5,
        );
      }
    }
  });
});
