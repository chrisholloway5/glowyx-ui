import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "money",
  title: "Money",
  description: "Exact sums, splits, percentages and formats for money, in any currency.",
  exports: [
    "minorDigits",
    "toMinor",
    "fromMinor",
    "sumMoney",
    "multiplyMoney",
    "splitMoney",
    "percentOff",
    "taxIn",
    "formatMoney",
    "formatMoneyRange",
    "MoneyAmount",
    "FormatMoneyOptions",
  ],
} as const satisfies Item;
