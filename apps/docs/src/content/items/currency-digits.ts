import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "currency-digits",
  title: "Currency Digits",
  description: "How many digits a currency has after the point, by ISO 4217.",
  exports: ["currencyDigits"],
} as const satisfies Item;
