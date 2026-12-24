import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "candlestick-rows",
  title: "Candlestick Rows",
  description: "Gathers rows of prices into candles, and finds their names, digits and places.",
} as const satisfies Item;
