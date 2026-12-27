import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "series-picker-colors",
  title: "Series Picker Colours",
  description: "The colour that each chosen series keeps while others come and go.",
} as const satisfies Item;
