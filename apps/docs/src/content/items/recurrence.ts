import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "recurrence",
  title: "Recurrence",
  description: "Reads, writes, words and unrolls the everyday part of calendar repeat rules.",
  exports: [
    "RecurrenceFrequency",
    "RecurrenceNth",
    "RecurrenceRule",
    "UnsupportedRecurrence",
    "RecurrenceTextOptions",
    "ParseRecurrenceOptions",
    "RecurrenceSeries",
    "ListOccurrencesOptions",
    "RecurrenceLabels",
    "DescribeRecurrenceOptions",
    "parseRecurrence",
    "formatRecurrence",
    "listOccurrences",
    "describeRecurrence",
  ],
  size: {
    limit: 3700,
    why: "Reading, writing, unrolling and wording a rule share what a rule is, and an app that shows one needs three of the four.",
  },
} as const satisfies Item;
