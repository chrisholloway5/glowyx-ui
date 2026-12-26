import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "adjacency-matrix-view",
  title: "Adjacency Matrix View",
  description: "Orders the nodes of a network, and finds the link from a row to a column.",
} as const satisfies Item;
