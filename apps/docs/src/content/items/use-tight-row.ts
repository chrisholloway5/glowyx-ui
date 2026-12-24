import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-tight-row",
  title: "useTightRow",
  description: 'Keeps a row still in which items get narrower beside a "more" button.',
} as const satisfies Item;
