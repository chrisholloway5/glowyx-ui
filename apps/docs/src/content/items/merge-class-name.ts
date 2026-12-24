import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "merge-class-name",
  title: "Merge className",
  description:
    "Joins a component's classes with the caller's className, whether a string or Base UI's state function.",
} as const satisfies Item;
