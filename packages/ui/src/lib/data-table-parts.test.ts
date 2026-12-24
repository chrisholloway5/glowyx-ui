import { afterEach, describe, expect, it } from "vitest";
import { countSelected, nearestTo, type SelectableTable, tableBeside } from "./data-table-parts.js";
import { defaultTableState } from "./table-model.js";

const ids = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `r${from + i}`);

/** Rows that are their own ids: 30 of them, of which 20 match, 10 on a page. */
function table(selected: string[], own: Partial<SelectableTable<string>> = {}) {
  return {
    mode: "client",
    state: { ...defaultTableState, selected },
    columns: [],
    visibleColumns: [],
    matchingRows: ids(1, 20),
    pageRows: ids(1, 10),
    rowCount: 20,
    getRowId: (row: string) => row,
    isSelected: (row: string) => selected.includes(row),
    ...own,
  } satisfies SelectableTable<string>;
}

afterEach(() => document.body.replaceChildren());

describe("countSelected", () => {
  it("tells this page, other pages and what a filter hides apart", () => {
    expect(countSelected(table(["r1", "r2", "r12", "r25", "r26", "r27"]))).toEqual({
      count: 6,
      onPage: 2,
      otherPages: 1,
      hidden: 3,
      elsewhere: 0,
    });
    expect(countSelected(table([]))).toMatchObject({ count: 0, otherPages: 0, hidden: 0 });
  });

  it("says of a server's rows only that they aren't here", () => {
    const own = { mode: "server", matchingRows: ids(1, 10) } as const;
    expect(countSelected(table(["r1", "r14", "r25"], own))).toEqual({
      count: 3,
      onPage: 1,
      otherPages: 0,
      hidden: 0,
      elsewhere: 2,
    });
  });

  it("counts all that match on a server, if it says how many", () => {
    const all = {
      mode: "server",
      state: { ...defaultTableState, allMatching: true },
      isSelected: () => true,
    } as const;
    expect(countSelected(table([], { ...all, rowCount: 340 }))).toMatchObject({
      count: 340,
      elsewhere: 330,
    });
    expect(countSelected(table([], { ...all, rowCount: undefined })).count).toBeUndefined();
  });
});

describe("tableBeside", () => {
  const draw = (html: string) => {
    document.body.innerHTML = html;
    return document.getElementById("me") as HTMLElement;
  };

  it("takes the table in the smallest box around both, the one before first", () => {
    const me = draw(
      `<table id="far"></table><div><div data-slot="table-container" id="a"><table></table></div>
       <p><i id="me"></i></p><table id="after"></table></div>`,
    );
    expect(tableBeside(me)?.id).toBe("a");
  });

  it("takes the one after it when there is none before, and nothing without any", () => {
    expect(tableBeside(draw('<i id="me"></i><table id="b"></table><table></table>'))?.id).toBe("b");
    expect(tableBeside(draw('<i id="me"></i>'))).toBeNull();
  });

  it("isn't misled by a table around it or in it", () => {
    const me = draw(
      '<table id="t"></table><table><tbody><tr><td id="me"><table></table></td></tr></tbody></table>',
    );
    expect(nearestTo(me, "table")?.id).toBe("t");
  });
});
