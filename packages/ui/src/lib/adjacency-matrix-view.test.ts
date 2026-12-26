import { expect, it } from "vitest";
import { type AdjacencyMatrixOrder, readAdjacency } from "./adjacency-matrix-view.js";

const nodes = [
  { id: "a", name: "Zoo", group: "one" },
  { id: "b", name: "apple" },
  { id: "c", name: "Bee", group: "two", color: "red" },
  { id: "d", name: "Cat", group: "one" },
];
const links = [
  { source: "a", target: "c", value: 2 },
  { source: "c", target: "a", value: 1 },
  { source: "a", target: "c", value: 3 },
  { source: "c", target: "c" },
  { source: "d", target: "c", value: 0 },
];
const read = (order?: AdjacencyMatrixOrder, directed = true) =>
  readAdjacency(nodes, links, directed, order, (a, b) => a.localeCompare(b, "en"));
const ids = (order?: AdjacencyMatrixOrder) => read(order).nodes.map(({ id }) => id);

it("orders by group where there are some, and as asked", () => {
  expect(ids()).toEqual(["a", "d", "c", "b"]);
  expect(ids("data")).toEqual(["a", "b", "c", "d"]);
  expect(ids("name")).toEqual(["b", "c", "d", "a"]);
  expect(ids("links")).toEqual(["c", "a", "b", "d"]);
  const plain = readAdjacency(undefined, links, true, undefined, () => 0);
  expect(plain.nodes.map(({ id }) => id)).toEqual(["a", "c", "d"]);
  expect(plain.blocks).toEqual([]);
});

it("counts the neighbours of a group", () => {
  expect(read().blocks).toEqual([
    { group: "one", span: 2 },
    { group: "two", span: 1 },
    { group: null, span: 1 },
  ]);
  expect(read("name").blocks).toEqual([]);
  expect(read().groups).toEqual([
    { name: "one", color: undefined },
    { name: "two", color: "red" },
  ]);
});

it("finds the link from a row to a column, and adds double ones", () => {
  const { linkAt, weighted, cycles } = read("data");
  expect(linkAt(0, 2)?.value).toBe(5);
  expect(linkAt(2, 0)?.value).toBe(1);
  expect(linkAt(2, 2)?.value).toBe(1);
  // Zero is no link.
  expect(linkAt(3, 2)).toBeUndefined();
  expect(weighted).toBe(true);
  expect(cycles).toBe(1);
});

it("names the ends of a link as the data has them", () => {
  const ends = (directed: boolean) =>
    read("name", directed).links.map(({ from, to }) => [from, to]);
  expect(ends(true)).toEqual([
    ["Zoo", "Bee"],
    ["Bee", "Zoo"],
    ["Bee", "Bee"],
  ]);
  expect(ends(false)).toEqual([
    ["Zoo", "Bee"],
    ["Bee", "Bee"],
  ]);
});

it("has a link without a direction in both halves", () => {
  const { linkAt, cycles } = read("data", false);
  expect(linkAt(0, 2)?.value).toBe(6);
  expect(linkAt(2, 0)).toBe(linkAt(0, 2));
  expect(cycles).toBe(0);
});
