import { afterEach, describe, expect, it, vi } from "vitest";
import { readOrgChart } from "./org-chart-people.js";
import type { TreeNode } from "./tree-data.js";

interface Row {
  id: number;
  label: string;
  lead: number | null;
}
const read = (rows: Row[], stackLeaves = true) =>
  readOrgChart(rows, { getParentId: (row) => row.lead, stackLeaves });
const names = (people: readonly { label: string }[]) => people.map(({ label }) => label);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("readOrgChart", () => {
  const rows: Row[] = [
    { id: 1, label: "Ana", lead: null },
    { id: 2, label: "Tom", lead: 1 },
    { id: 3, label: "Mei", lead: 1 },
    { id: 4, label: "Omar", lead: 1 },
    { id: 5, label: "Lea", lead: 3 },
    { id: 6, label: "Noah", lead: 5 },
  ];

  it("counts everybody below, at all levels", () => {
    const { all } = read(rows);
    expect([...all.values()].map(({ id, count }) => `${id}:${count}`)).toEqual([
      "1:5",
      "2:0",
      "3:2",
      "5:1",
      "6:0",
      "4:0",
    ]);
  });

  it("puts those without a team first where they stand below each other", () => {
    const top = read(rows).top[0];
    expect(names(top?.people ?? [])).toEqual(["Tom", "Omar", "Mei"]);
    expect(top?.stacked).toBe(2);
    const wide = read(rows, false).top[0];
    expect(names(wide?.people ?? [])).toEqual(["Tom", "Mei", "Omar"]);
    expect(wide?.stacked).toBe(0);
  });

  it("leaves one alone beside a team in its place", () => {
    const top = read(rows.filter(({ id }) => id !== 4)).top[0];
    expect(names(top?.people ?? [])).toEqual(["Tom", "Mei"]);
    expect(top?.stacked).toBe(0);
  });

  it("starts a tree of their own with somebody whose lead isn't there", () => {
    expect(names(read([...rows, { id: 7, label: "Ivy", lead: 99 }]).top)).toEqual(["Ana", "Ivy"]);
  });

  it("cuts two apart who lead each other", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { top, all } = read([
      { id: 21, label: "Yin", lead: 22 },
      { id: 22, label: "Yang", lead: 21 },
    ]);
    expect(names(top)).toEqual(["Yin"]);
    expect(all.size).toBe(2);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("reads a tree that holds itself once", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const loop: TreeNode = { id: "loop", label: "Loop" };
    loop.children = [loop, { id: "other", label: "Other" }];
    expect(names(readOrgChart([loop], { stackLeaves: true }).top[0]?.people ?? [])).toEqual([
      "Other",
    ]);
  });

  it("reads a chain of 20,000", () => {
    const chain = Array.from({ length: 20_000 }, (_, id) => ({
      id,
      label: `${id}`,
      lead: id === 0 ? null : id - 1,
    }));
    expect(read(chain).top[0]?.count).toBe(19_999);
  });
});
