import type { Item } from "../item.ts";

// Without `exports`: the templates take the tasks from their own file, and they stay out of glowyx-ui.
export default {
  kind: "lib",
  id: "sample-tasks",
  title: "Sample Tasks",
  description: "Forty-eight invented tasks of three projects, for lists, boards and plans.",
} as const satisfies Item;
