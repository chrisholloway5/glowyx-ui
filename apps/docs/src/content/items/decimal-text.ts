import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "decimal-text",
  title: "Decimal Text",
  description: "Reads and writes exact decimal numbers in any locale, without rounding errors.",
  exports: [
    "parseDecimal",
    "formatDecimal",
    "compareDecimals",
    "roundDecimal",
    "decimalParts",
    "DecimalParts",
    "FormatDecimalOptions",
  ],
} as const satisfies Item;
