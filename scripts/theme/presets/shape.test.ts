import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type Selector, transform } from "lightningcss";
import { describe, expect, it } from "vitest";
import { classesOf } from "../../../apps/docs/src/site/themes/class-file.ts";
import { loadLibrary } from "../../items/library.ts";
import { repo } from "../../items/load.ts";
import { plainCss, readsIn } from "../reads.ts";
import { componentGroups, loadGroups } from "../tokens.ts";
import { densities, density, TARGET } from "./shape-density.ts";
import { DARK, LIGHT, states, YELLOW } from "./shape-focus.ts";
import { corners } from "./shape-radius.ts";
import { type ShapeSheet, variablesOf } from "./shape-sheet.ts";
import { shapeFiles, shapeSheets } from "./shape-write.ts";

const library = await loadLibrary();
const listed = new Map(
  [...loadGroups(), ...componentGroups(library.items)]
    .flatMap(({ tokens }) => tokens)
    .map(({ name, derives }) => [name, derives] as const),
);
const read = new Set(
  library.sources
    .filter((path) => /\.tsx?$/.test(path))
    .flatMap((path) => readsIn(library.read(path)))
    .map(({ name }) => name),
);

/** What only the rules of the file itself read, which are not for an app to set. */
const readInside = ({ layered = "", rules = "" }: ShapeSheet, name: string) =>
  `${layered}${rules}`.includes(`var(--${name}`);

describe("the files of the settings of shape and feel", () => {
  it("are as the tables beside them say", { timeout: 60_000 }, () => {
    for (const [path, text] of shapeFiles())
      expect(readFileSync(join(repo, path), "utf8"), path).toBe(text);
  });

  it.each(shapeSheets.map((sheet) => [sheet.id, sheet] as const))(
    "%s sets only variables that a component or the file itself reads",
    (_id, sheet) => {
      const names = variablesOf(sheet).filter(
        (name) => name !== "radius" && !readInside(sheet, name),
      );
      expect(names.filter((name) => !read.has(name))).toEqual([]);
      expect(names.filter((name) => !listed.has(name))).toEqual([]);
    },
  );

  it.each(shapeSheets.map((sheet) => [sheet.id, sheet] as const))(
    "%s has a class that takes a part back to the default",
    (_id, sheet) => {
      // The corner of the page has a value in each class: the theme declares it, so it can't be left out.
      const back = Object.values(sheet.classes).filter((values) =>
        Object.keys(values).every((name) => name === "radius"),
      );
      expect(back.length).toBeGreaterThan(0);
    },
  );

  it.each(shapeSheets.map((sheet) => [sheet.id, sheet] as const))(
    "%s says every variable in each class, so that none stays from the part around",
    (id, sheet) => {
      const css = readFileSync(join(repo, `packages/ui/src/themes/${id}.css`), "utf8");
      const names = variablesOf(sheet).map((name) => `--${name}`);
      for (const { name, sets } of classesOf(css)) {
        const said = sets.map(([variable]) => variable);
        expect(
          names.filter((variable) => !said.includes(variable)),
          name,
        ).toEqual([]);
      }
    },
  );
});

/** Whether the selector matches nothing without one of the classes, in whichever way it matches. */
const needs = (selector: Selector, names: ReadonlySet<string>): boolean =>
  selector.some((part) => {
    if (part.type === "class") return names.has(part.name);
    if (part.type !== "pseudo-class" || part.kind === "not") return false;
    if (part.kind === "host") return needs(part.selectors ?? [], names);
    const ways = "selectors" in part && part.selectors ? part.selectors : [];
    return ways.length > 0 && ways.every((way) => needs(way, names));
  });

/** How many rules a file has, and the lines of those that reach a page without the classes. */
function rulesOf(css: string, names: ReadonlySet<string>) {
  const loose: number[] = [];
  let count = 0;
  transform({
    filename: "preset.css",
    code: Buffer.from(css),
    visitor: {
      Rule: {
        // Who asks the system for more contrast gets it without a class, as mode-contrast says.
        media: (rule) =>
          JSON.stringify(rule.value.query).includes("prefers-contrast") ? [] : undefined,
        style(rule) {
          count++;
          if (!rule.value.selectors.every((selector) => needs(selector, names)))
            loose.push(rule.value.loc.line + 1);
        },
      },
    },
  });
  return { count, loose };
}

describe("a page that has none of a file's classes", () => {
  const themes = join(repo, "packages/ui/src/themes");
  const files = readdirSync(themes).filter((name) => /^(preset|mode)-.+\.css$/.test(name));

  it.each(files)("stays as it was when it imports %s", (file) => {
    const css = readFileSync(join(themes, file), "utf8");
    const { count, loose } = rulesOf(css, new Set(classesOf(css).map(({ name }) => name)));
    expect(count).toBeGreaterThan(0);
    expect(loose, "the lines of the rules that change it").toEqual([]);
  });

  it.each([
    [".c", 1],
    [":host", 1],
    ["p:not(.a)", 1],
    ["p:where(.a, .c)", 1],
    [".a, p", 1],
    [".a.a, :host(.a)", 0],
    ["p:where(:is(.a, .b), :is(.a, .b) *, :host(.a) *)", 0],
  ])("would be changed by %s: %d", (selector, count) => {
    expect(rulesOf(`${selector} { top: 0 }`, new Set(["a", "b"])).loose).toHaveLength(count);
  });
});

/** A length in pixels at the usual size of the root. */
const pixels = (length = "") => {
  const [, number, unit] = /^([\d.]+)(rem|px)$/.exec(length) ?? [];
  return Number(number) * (unit === "rem" ? 16 : 1);
};

describe("preset-radius", () => {
  it("has the corner of the theme as its default", () => {
    const page = loadGroups()
      .flatMap(({ tokens }) => tokens)
      .find(({ name }) => name === "radius");
    expect(corners.round).toEqual({ radius: page?.value });
  });

  it("gets rounder from one style to the next", () => {
    const all = Object.values(corners).map((values) => pixels(values.radius));
    expect(all).toEqual([...all].sort((a, b) => a - b));
  });
});

describe("preset-density", () => {
  const names = variablesOf(density);
  const inOrder = ["compact", "cozy", "normal", "touch"].map((name) => {
    const values = density.classes[`density-${name}`] ?? {};
    return names.map((variable) => pixels(values[variable] ?? listed.get(variable)));
  });

  it("is made of whole pixels", () => {
    expect(inOrder.flat().filter((value) => !Number.isInteger(value))).toEqual([]);
  });

  it("grows from one density to the next, and nothing shrinks on the way", () => {
    const wrong = names.filter((_, at) =>
      inOrder.some(
        (values, step) => step > 0 && (values[at] ?? 0) < (inOrder[step - 1]?.[at] ?? 0),
      ),
    );
    expect(wrong).toEqual([]);
  });

  it("keeps what can be pressed at 24px or more, and at 40px for a finger", () => {
    for (const { controls, xs = TARGET } of Object.values(densities))
      expect(Math.min(xs, ...controls)).toBeGreaterThanOrEqual(TARGET);
    expect(Math.min(...densities.touch.controls)).toBe(40);
  });

  it("leaves the size of the text alone", () => {
    expect(
      names.filter((name) => /text|size-|type|leading/.test(name) && !/checkbox|radio/.test(name)),
    ).toEqual([]);
  });

  it("makes a table's row as high as a button", () => {
    const line = 20;
    for (const { cell, controls } of Object.values(densities))
      expect(line + 2 * cell[1]).toBe(controls[1]);
  });
});

describe("preset-focus", () => {
  const light = (hex: string) => {
    const digits = hex.slice(1).length === 3 ? hex.slice(1).replace(/./g, "$&$&") : hex.slice(1);
    const [r = 0, g = 0, b = 0] = [0, 2, 4].map((at) => {
      const share = Number.parseInt(digits.slice(at, at + 2), 16) / 255;
      return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
  };

  it("has a light and a dark line, one of which stands out from any colour", () => {
    const [dark, bright] = [light(DARK), light(LIGHT)];
    const weakest = Math.min(
      ...Array.from({ length: 101 }, (_, share) => 0.05 + share / 100).map((other) =>
        Math.max(bright / other, other / dark),
      ),
    );
    expect(weakest).toBeGreaterThan(4.4);
    expect(light(YELLOW) / dark).toBeGreaterThan(14);
  });

  it("knows every way in which a component shows its ring around itself", () => {
    const words = new Set(
      library.sources
        .filter((path) => /\.tsx?$/.test(path))
        .flatMap((path) => [
          ...library.read(path).matchAll(/([^\s"'`]+):ring-\(length:--glowyx-ring-width/g),
        ])
        .map(([, before = ""]) => before),
    );
    const itself = [...words].filter((word) =>
      /^(peer-|has-|has-\[>?\w*:?)?(focus|data-focused)[\w-]*\]?$/.test(word),
    );
    expect(itself.filter((word) => !states[word])).toEqual([]);
    expect(Object.keys(states).filter((word) => !words.has(word))).toEqual([]);
  });
});

it("has the defaults of the lists at hand", () => {
  expect(plainCss(listed.get("glowyx-control-md") ?? "")).toBe("2.5rem");
});
