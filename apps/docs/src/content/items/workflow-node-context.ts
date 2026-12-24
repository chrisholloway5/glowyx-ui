import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "workflow-node-context",
  title: "Workflow Node Context",
  description: "How a canvas and the steps on it speak to each other: drags, joints and menus.",
} as const satisfies Item;
