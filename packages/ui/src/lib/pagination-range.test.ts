import { describe, expect, it } from "vitest";
import { paginationRange } from "./pagination-range.js";

describe("paginationRange", () => {
  it("lists every page when they fit", () => {
    expect(paginationRange({ page: 3, pageCount: 5 })).toEqual([1, 2, 3, 4, 5]);
  });

  it("shortens a long range around the current page", () => {
    expect(paginationRange({ page: 1, pageCount: 10 })).toEqual([1, 2, 3, 4, 5, "ellipsis", 10]);
    expect(paginationRange({ page: 5, pageCount: 10 })).toEqual([
      1,
      "ellipsis",
      4,
      5,
      6,
      "ellipsis",
      10,
    ]);
    expect(paginationRange({ page: 10, pageCount: 10 })).toEqual([1, "ellipsis", 6, 7, 8, 9, 10]);
    expect(paginationRange({ page: 5, pageCount: 10, siblings: 0 })).toEqual([
      1,
      "ellipsis",
      5,
      "ellipsis",
      10,
    ]);
  });

  it("keeps one length on every page, and never hides a single page behind an ellipsis", () => {
    for (const siblings of [0, 1, 2]) {
      for (let page = 1; page <= 20; page += 1) {
        const range = paginationRange({ page, pageCount: 20, siblings });
        expect(range).toHaveLength(2 * siblings + 5);
        for (const [i, item] of range.entries()) {
          if (item === "ellipsis")
            expect(Number(range[i + 1]) - Number(range[i - 1])).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });

  it("clamps the page, and gives no pages for none", () => {
    expect(paginationRange({ page: 0, pageCount: 10 })).toEqual(
      paginationRange({ page: 1, pageCount: 10 }),
    );
    expect(paginationRange({ page: 99, pageCount: 10 })).toEqual(
      paginationRange({ page: 10, pageCount: 10 }),
    );
    expect(paginationRange({ page: 1, pageCount: 0 })).toEqual([]);
  });

  it("treats a page that is not a number as page 1, and drops its fraction", () => {
    expect(paginationRange({ page: Number.NaN, pageCount: 10 })).toEqual(
      paginationRange({ page: 1, pageCount: 10 }),
    );
    expect(paginationRange({ page: 2.7, pageCount: 10 })).toEqual(
      paginationRange({ page: 2, pageCount: 10 }),
    );
  });

  it("gives no pages for a count that is not a whole, positive number", () => {
    expect(paginationRange({ page: 1, pageCount: Number.NaN })).toEqual([]);
    expect(paginationRange({ page: 1, pageCount: Number.POSITIVE_INFINITY })).toEqual([]);
    expect(paginationRange({ page: 1, pageCount: -1 })).toEqual([]);
  });

  it("shortens from one page past the slots", () => {
    expect(paginationRange({ page: 4, pageCount: 7 })).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(paginationRange({ page: 1, pageCount: 8 })).toEqual([1, 2, 3, 4, 5, "ellipsis", 8]);
  });

  it("treats a negative or unusable siblings as the default or 0", () => {
    expect(paginationRange({ page: 5, pageCount: 10, siblings: -1 })).toEqual(
      paginationRange({ page: 5, pageCount: 10, siblings: 0 }),
    );
    expect(paginationRange({ page: 5, pageCount: 10, siblings: Number.NaN })).toEqual(
      paginationRange({ page: 5, pageCount: 10 }),
    );
  });
});
