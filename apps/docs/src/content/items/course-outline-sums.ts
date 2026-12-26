import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "course-outline-sums",
  title: "Course Outline Sums",
  description: "What is done and what is left in the chapters of a Course Outline.",
} as const satisfies Item;
