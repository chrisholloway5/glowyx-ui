import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-dialog-body",
  title: "Dialog Body Hook",
  description: "The scrolling body of dialogs, drawers and sheets, named by the window's title.",
} as const satisfies Item;
