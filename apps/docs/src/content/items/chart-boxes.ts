import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-boxes",
  title: "Chart Boxes",
  description: "The boxes of a box plot, with their whiskers, outliers, notches and dots.",
} as const satisfies Item;
