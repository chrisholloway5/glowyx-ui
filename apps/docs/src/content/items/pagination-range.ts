import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "pagination-range",
  title: "Pagination range",
  description: "Which page numbers to show, and where the gaps go.",
  exports: ["PaginationRangeItem", "PaginationRangeOptions", "paginationRange"],
} as const satisfies Item;
