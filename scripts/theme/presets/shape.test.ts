import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { classesOf } from "../../../apps/docs/src/site/themes/class-file.ts";
import { loadLibrary } from "../../items/library.ts";
import { repo } from "../../items/load.ts";
import { plainCss, readsIn } from "../reads.ts";
import { componentGroups, loadGroups } from "../tokens.ts";
import { densities, density, TARGET } from "./shape-density.ts";
import { corners } from "./shape-radius.ts";
import { variablesOf } from "./shape-sheet.ts";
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

describe("the files of the settings of shape and feel", () => {
  it("are as the tables beside them say", { timeout: 60_000 }, () => {
    for (const [path, text] of shapeFiles())
      expect(readFileSync(join(repo, path), "utf8"), path).toBe(text);
  });

  it.each(shapeSheets.map((sheet) => [sheet.id, sheet] as const))(
    "%s sets only variables that a component reads",
    (_id, sheet) => {
      const names = variablesOf(sheet).filter((name) => name !== "radius");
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

it("has the defaults of the lists at hand", () => {
  expect(plainCss(listed.get("glowyx-control-md") ?? "")).toBe("2.5rem");
});
