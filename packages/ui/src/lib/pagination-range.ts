export type PaginationRangeItem = number | "ellipsis";

export interface PaginationRangeOptions {
  /** The current page, counting from 1. */
  page: number;
  /** How many pages there are. */
  pageCount: number;
  /** How many pages to show on each side of the current one. Default 1. */
  siblings?: number | undefined;
}

function run(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

/**
 * The pages to show: the first, the last, the current one and its siblings, with "ellipsis" in
 * each gap. Past `2 × siblings + 5` pages the list always has that many entries, so the control
 * keeps its width as the page changes, and an ellipsis always stands for two pages or more.
 * Numbers are cut to whole ones, `page` is clamped into 1 to `pageCount` (a `page` that is not a
 * number counts as 1, a `siblings` that is not a number as the default 1, below 0 as 0), and
 * there are no pages, so `[]`, when `pageCount` is below 1 or not a number.
 * Kept free of "use client" so server components can call it.
 */
export function paginationRange(options: PaginationRangeOptions): PaginationRangeItem[] {
  if (!Number.isFinite(options.pageCount)) return [];
  const pageCount = Math.trunc(options.pageCount);
  if (pageCount < 1) return [];
  const siblings = Number.isFinite(options.siblings)
    ? Math.max(0, Math.trunc(options.siblings as number))
    : 1;
  const slots = 2 * siblings + 5;
  if (pageCount <= slots) return run(1, pageCount);
  const current = Math.min(
    Math.max(Number.isFinite(options.page) ? Math.trunc(options.page) : 1, 1),
    pageCount,
  );
  if (current <= siblings + 3) {
    return [...run(1, 2 * siblings + 3), "ellipsis", pageCount];
  }
  if (current >= pageCount - siblings - 2) {
    return [1, "ellipsis", ...run(pageCount - 2 * siblings - 2, pageCount)];
  }
  return [1, "ellipsis", ...run(current - siblings, current + siblings), "ellipsis", pageCount];
}
