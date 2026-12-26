import { expect, it } from "vitest";
import { fontList, fontPairings } from "./font-list.js";

const ids = new Set(fontList.map(({ id }) => id));

it("names each font once, by class and then by name", () => {
  expect(ids.size).toBe(fontList.length);
  const order = ["sans", "serif", "slab", "mono", "display", "handwriting"];
  const sorted = [...fontList].sort(
    (a, b) => order.indexOf(a.class) - order.indexOf(b.class) || (a.family < b.family ? -1 : 1),
  );
  expect(fontList).toEqual(sorted);
});

it("has only fonts that anybody may use, with a weight and a script", () => {
  for (const font of fontList) {
    expect(["OFL-1.1", "Apache-2.0", "UFL-1.0"], font.id).toContain(font.licence);
    expect(font.weights.length, font.id).toBeGreaterThan(0);
    expect(font.scripts.length, font.id).toBeGreaterThan(0);
    expect(font.package, font.id).toMatch(
      font.variable ? /^@fontsource-variable\// : /^@fontsource\//,
    );
  }
});

it("names fonts of the list wherever it speaks of others", () => {
  const named = [
    ...fontList.flatMap(({ pairing = [] }) => pairing.map(({ font }) => font)),
    ...fontPairings.flatMap(({ heading, body, mono, arabic, script }) => [
      heading,
      body,
      mono,
      ...(arabic ? [arabic] : []),
      ...(script ? [script] : []),
    ]),
  ];
  expect(named.filter((id) => !ids.has(id))).toEqual([]);
});

it("has a pairing's code in a font for code", () => {
  const mono = new Set(fontList.filter((font) => font.class === "mono").map(({ id }) => id));
  expect(fontPairings.filter((pairing) => !mono.has(pairing.mono))).toEqual([]);
});
