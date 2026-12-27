import { describe, expect, it } from "vitest";
import { recordPosition, recordStep, type StepTable, stepRows } from "./record-steps.js";
import { defaultTableState, pageRows } from "./table-model.js";

const all = ["a", "b", "c", "d", "e", "f", "g"];

function client(state: Partial<StepTable<string>["state"]> = {}): StepTable<string> {
  const whole = { ...defaultTableState, pageSize: 3, ...state };
  return {
    mode: "client",
    state: whole,
    matchingRows: all,
    pageRows: pageRows(all, whole),
    rowCount: all.length,
    getRowId: (row) => row,
  };
}
function server(page: number, rowCount: number | undefined): StepTable<string> {
  const state = { ...defaultTableState, pageSize: 3, page };
  const rows = pageRows(all, state);
  return { mode: "server", state, matchingRows: rows, pageRows: rows, rowCount, getRowId: String };
}
const step = (table: StepTable<string>, row: string, by: 1 | -1) => {
  const rows = stepRows(table);
  return recordStep(table, rows, { index: rows.indexOf(row), isGap: false }, by);
};

describe("steps from record to record", () => {
  it("goes on within a page, and turns it at its end", () => {
    expect(step(client(), "a", 1)).toEqual({ row: "b", page: undefined });
    expect(step(client(), "c", 1)).toEqual({ row: "d", page: 2 });
    expect(step(client({ page: 2 }), "d", -1)).toEqual({ row: "c", page: 1 });
    // Somebody has turned the page of the table meanwhile.
    expect(step(client({ page: 3 }), "a", 1)).toEqual({ row: "b", page: 1 });
  });

  it("ends where the list does", () => {
    expect(step(client(), "a", -1)).toBeUndefined();
    expect(step(client({ page: 3 }), "g", 1)).toBeUndefined();
    expect(step(client({ pageSize: "all" }), "f", 1)).toEqual({ row: "g", page: undefined });
  });

  it("goes on from the gap that a record has left", () => {
    const table = client();
    // "b" was the second one, and "c" has taken its place.
    const rows = all.filter((row) => row !== "b");
    expect(recordStep(table, rows, { index: 1, isGap: true }, 1)).toMatchObject({ row: "c" });
    expect(recordStep(table, rows, { index: 1, isGap: true }, -1)).toMatchObject({ row: "a" });
    expect(recordStep(table, rows, { index: 6, isGap: true }, 1)).toBeUndefined();
    expect(recordStep(table, [], { index: 0, isGap: true }, -1)).toBeUndefined();
  });

  it("counts a pinned row once, where it stands on every page", () => {
    const table = client({ pinnedRows: { top: ["d"], bottom: ["a"] } });
    expect(stepRows(table)).toEqual(["d", "b", "c", "e", "f", "g", "a"]);
    expect(step(table, "d", 1)).toEqual({ row: "b", page: undefined });
    expect(step(table, "e", 1)).toEqual({ row: "f", page: 2 });
    // It is on this page, too.
    expect(step(table, "g", 1)).toEqual({ row: "a", page: undefined });
  });

  it("knows of a server's next page only its number", () => {
    expect(step(server(1, 7), "c", 1)).toEqual({ page: 2 });
    expect(step(server(2, 7), "d", -1)).toEqual({ page: 1 });
    expect(step(server(3, 7), "g", 1)).toBeUndefined();
    expect(step(server(1, 7), "a", -1)).toBeUndefined();
    // Without a total, a full page may have another one after it.
    expect(step(server(2, undefined), "f", 1)).toEqual({ page: 3 });
    expect(step(server(3, undefined), "g", 1)).toBeUndefined();
  });

  it("says the place in the whole list", () => {
    expect(recordPosition(client({ page: 2 }), 4)).toBe(5);
    expect(recordPosition(server(3, 7), 0)).toBe(7);
  });
});
