import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "kanban-moves",
  title: "Kanban Moves",
  description: "Puts a card of a Kanban in its new place, on a server too.",
  exports: ["KanbanCardData", "KanbanPlace", "KanbanMove", "moveCard"],
} as const satisfies Item;
