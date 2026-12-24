import type { Item } from "../item.ts";

// Without `exports`: the templates take the parts from their own file, and they stay out of glowyx-ui.
export default {
  kind: "lib",
  id: "task-parts",
  title: "Task Parts",
  description: "The marks, pickers and fields for tasks that lists, boards and projects share.",
  size: {
    limit: 6000,
    why: "It is two marks, two selects, a picker for people, a date and a field, which a task's row or page needs together.",
  },
} as const satisfies Item;
