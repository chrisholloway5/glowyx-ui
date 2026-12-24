import { describe, expect, it } from "vitest";
import {
  type ArcOrder,
  arcOrder,
  arcsOf,
  dotSizes,
  groupsOf,
  nameRoom,
  nameSize,
  nameSteps,
  neighbours,
} from "./arc-diagram-layout.js";
import { type GraphNode, graph } from "./graph-data.js";

const net = (names: string | GraphNode[], links: string[], directed = false) =>
  graph(
    typeof names === "string" ? Array.from(names, (id) => ({ id })) : names,
    links.map((link) => ({ source: link[0] as string, target: link[1] as string })),
    { merge: true, directed, missingValue: 1 },
  );
const row = (data: ReturnType<typeof net>, order: ArcOrder) =>
  arcOrder(data, neighbours(data), order)
    .map((node) => data.nodes[node]?.id)
    .join("");
/** The arcs' lengths together, in names. */
const length = (order: string, links: string[]) =>
  links.reduce(
    (sum, link) =>
      sum + Math.abs(order.indexOf(link[0] as string) - order.indexOf(link[1] as string)),
    0,
  );

describe("neighbours", () => {
  it("has each linked node once, and never the node itself", () => {
    expect(neighbours(net("abc", ["ab", "ba", "aa", "ca"], true))).toEqual([[1, 2], [0], [0]]);
  });
});

describe("arcOrder", () => {
  it("keeps the order of the data", () => {
    expect(row(net("cab", ["ab"]), "data")).toBe("cab");
  });

  it("starts with the most links, and keeps the data's order among equals", () => {
    expect(row(net("abcd", ["cb", "cd", "ca", "db"]), "links")).toBe("cbda");
  });

  it("goes group by group, and those without one stand last", () => {
    const nodes = [
      { id: "a" },
      { id: "b", group: "Two" },
      { id: "c", group: "One" },
      { id: "d", group: "Two" },
    ];
    expect(row(net(nodes, []), "group")).toBe("bdca");
    expect(groupsOf(net(nodes, []))).toEqual(["Two", "One"]);
  });

  it("brings linked names near each other, and finds the same row each time", () => {
    const links = ["ah", "hc", "cf", "fb", "be", "eg", "gd"];
    const close = row(net("abcdefgh", links), "close");
    // A chain can be laid out so that every arc goes to the next name.
    expect(length(close, links)).toBeLessThan(length("abcdefgh", links) / 2);
    expect(row(net("abcdefgh", links), "close")).toBe(close);
    expect(Array.from(close).sort().join("")).toBe("abcdefgh");
  });
});

describe("arcsOf", () => {
  it("has the wide arcs first, and says which go back", () => {
    const arcs = arcsOf(net("abc", ["ab", "ca"], true), [10, 50, 90]);
    expect(arcs).toEqual([
      { link: 1, source: 2, target: 0, from: 10, span: 80, most: 100, back: true },
      { link: 0, source: 0, target: 1, from: 10, span: 40, most: 77.5, back: false },
    ]);
  });
});

describe("dotSizes", () => {
  it("goes by the area, and gives a missing amount the smallest dot", () => {
    expect(dotSizes([4, 1, 0, null])).toEqual([0.875, 0.625, 0.375, 0.375]);
    expect(dotSizes([0, null])).toEqual([]);
  });
});

describe("nameSize", () => {
  it("breaks between words, and inside a word that is too long", () => {
    expect(nameSize("Ada").lines).toBe(1);
    expect(nameSize("Department of transport")).toMatchObject({ width: 7, lines: 2 });
    expect(nameSize("Verfügbarkeitsanforderungen").lines).toBe(2);
    expect(nameSize("東京都").width).toBeGreaterThan(nameSize("abc").width);
  });
});

describe("nameRoom", () => {
  const places = Array.from({ length: 12 }, (_, i) => ((i + 0.5) / 12) * 100);
  const widths = places.map(() => 5);

  it("shows no two names over each other at any width", () => {
    const from = nameRoom(
      places,
      widths,
      places.map((_, i) => i % 5),
    );
    nameSteps.forEach((step, s) => {
      const width = Math.max(15, step);
      const shown = places.flatMap((place, i) => {
        const first = from[i];
        if (first === null || first === undefined || first > s) return [];
        return [Math.max(0, Math.min(width - 5, (place / 100) * width - 2.5))];
      });
      expect(shown.length).toBeGreaterThan(0);
      for (let i = 1; i < shown.length; i++)
        expect((shown[i] as number) - (shown[i - 1] as number)).toBeGreaterThanOrEqual(5);
    });
  });

  it("gives the room to the name with the most links first", () => {
    expect(nameRoom([40, 50, 60], [6, 6, 6], [1, 9, 1])[1]).toBe(0);
    expect(nameRoom([40, 50, 60], [6, 6, 6], [1, 9, 1])[0]).not.toBe(0);
  });
});
