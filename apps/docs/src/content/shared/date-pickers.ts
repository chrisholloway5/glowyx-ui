import type { PropRow } from "../types.ts";
import { containerRow, sideOffsetRow, sideRow } from "./popups.ts";

/** What Date Picker, Date Range Picker and Period Picker say in the same words. */

export const pickerOpenRows = {
  open: {
    type: "boolean",
    description: "Whether the calendar is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it starts open, when you don't control it.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description:
      "Runs when it opens or closes. details has the reason, and cancel() to leave it as it is.",
  },
} as const satisfies Record<string, PropRow>;

export const pickerSettingsRows = {
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of every part. Without it, a DateSettingsProvider's, else en-US until the page is hydrated and the reader's own after that.",
  },
  timeZone: { type: "string", description: "Whose today it is. Default: the reader's." },
  weekStartsOn: {
    type: "0 | 1 | 2 | 3 | 4 | 5 | 6",
    description: "The first day of a week, from 0 (Sunday). Default: the locale's.",
  },
  now: {
    type: "string | number | Date",
    description: "The time on the server, for what depends on today in its HTML.",
  },
} as const satisfies Record<string, PropRow>;

export const pickerControlRows = {
  form: { type: "string", description: "The id of a form that isn't around the picker." },
  required: { type: "boolean", default: "false", description: "Refuses an empty value." },
  disabled: { type: "boolean", default: "false", description: "Takes the picker out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description:
      "The value can be read and submitted but not changed. The calendar still opens, to look at.",
  },
  invalid: {
    type: "boolean",
    default: "false",
    description: "Marks the picker as wrong. In a Field, use the Field's invalid.",
  },
} as const satisfies Record<string, PropRow>;

/** The props of the popup that people reach for. */
export const pickerContentRows = {
  side: sideRow("the popup", "the field"),
  sideOffset: sideOffsetRow("the popup", "the field"),
  align: {
    type: '"start" | "center" | "end"',
    default: '"start"',
    description: "How the popup lines up with the field along that side.",
  },
  container: containerRow("the popup"),
} as const satisfies Record<string, PropRow>;

export const pickerKeys = [
  { keys: "Alt + Arrow Down", action: "In the field, opens the calendar." },
  {
    keys: "Arrow keys",
    action: "In the calendar, move by a day or a week, also into the next month.",
  },
  { keys: "Home or End", action: "Moves to the first or the last day of the week." },
  { keys: "Page Up or Page Down", action: "Moves by a month, and with Shift by a year." },
  { keys: "Tab", action: "Goes round the parts of the popup." },
] as const;

export const pickerMotion =
  "The popup fades and grows in from 95% over 150 ms. With reduced motion it is there at once.";
