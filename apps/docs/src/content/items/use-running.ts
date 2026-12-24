import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-running",
  title: "useRunning",
  description:
    "Whether an effect should move: on screen, in a visible tab and not stopped by its speed or by the page.",
} as const satisfies Item;
