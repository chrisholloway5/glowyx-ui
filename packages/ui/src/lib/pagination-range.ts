export type PaginationRangeItem = number | "ellipsis";

export interface PaginationRangeOptions {
  /** The current page, counting from 1. */
  page: number;
  /** How many pages there are. */
  pageCount: number;
  /** How many pages to show on each side of the current one. Default 1. */
  siblings?: number;
}

function run(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

/**
 * The pages to show: the first, the last, the current one and its siblings, with "ellipsis" in
 * each gap. Past `2 × siblings + 5` pages the list always has that many entries, so the control
 * keeps its width as the page changes, and an ellipsis always stands for two pages or more.
 * Kept free of "use client" so server components can call it.
 */
export function paginationRange({
  page,
  pageCount,
  siblings = 1,
}: PaginationRangeOptions): PaginationRangeItem[] {
  if (pageCount < 1) return [];
  const slots = 2 * siblings + 5;
  if (pageCount <= slots) return run(1, pageCount);
  const current = Math.min(Math.max(page, 1), pageCount);
  if (current <= siblings + 3) {
    return [...run(1, 2 * siblings + 3), "ellipsis", pageCount];
  }
  if (current >= pageCount - siblings - 2) {
    return [1, "ellipsis", ...run(pageCount - 2 * siblings - 2, pageCount)];
  }
  return [1, "ellipsis", ...run(current - siblings, current + siblings), "ellipsis", pageCount];
}
