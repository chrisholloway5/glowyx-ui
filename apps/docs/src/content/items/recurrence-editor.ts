import type { RecurrenceEditorOwnProps, RecurrenceSelectOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs, PropRow } from "../types.ts";

const value = {
  valueAs: {
    type: '"text" | "object"',
    default: '"text"',
    description: "Whether the value is the text of iCalendar or a RecurrenceRule.",
  },
  value: {
    type: "string | RecurrenceRule | null",
    description: "The rule, when you keep it yourself. null is never.",
  },
  defaultValue: {
    type: "string | RecurrenceRule | null",
    default: "null",
    description: "The rule at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value) => void",
    description: "Runs for every change, also when the rule moves along with start.",
  },
} as const satisfies Record<string, PropRow>;

const rows: PropDocs<RecurrenceSelectOwnProps> = {
  start: {
    type: "PlainDate | PlainDateTime",
    description:
      'The first time, which always happens: "2026-12-24", or "2026-12-24T09:00" on the event\'s own clock. The choices are made from it.',
  },
  timeZone: {
    type: "string",
    description:
      "The event's zone. With it and a time in start, the end of a rule is written as a moment, as calendars want it.",
  },
  frequencies: {
    type: '("daily" | "weekly" | "monthly" | "yearly")[]',
    description: "What can be chosen. Without it, all four.",
  },
  maxCount: {
    type: "number",
    description: "The most times it can happen. With a limit, every rule has an end.",
  },
  maxUntil: { type: "PlainDate", description: "The latest end." },
  required: { type: "boolean", default: "false", description: "Leaves out Never." },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The height of the fields: 32 or 40px.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes it out of use." },
  name: {
    type: "string",
    description: "Sent with the form as the text of the rule, and empty for never.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language. Without it, a DateSettingsProvider's, else the reader's.",
  },
  weekStartsOn: {
    type: "0 | 1 | 2 | 3 | 4 | 5 | 6",
    description:
      "Where a week begins. Every second week counts from there too. Without it, the locale's.",
  },
  labels: {
    type: "Partial<RecurrenceEditorLabels>",
    description:
      "Your own words. The sentences are in sentences, as describeRecurrence takes them.",
  },
};

const editorRows: PropDocs<Omit<RecurrenceEditorOwnProps, keyof RecurrenceSelectOwnProps>> = {
  preview: {
    type: "number",
    default: "3",
    description: "So many of the next dates stand below the sentence.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows the sentence alone. The rule is still sent.",
  },
};

export default {
  kind: "component",
  id: "recurrence-editor",
  title: "Recurrence Editor",
  description: "Says how something repeats: every weekday, or monthly on the last Friday.",
  category: "dates",
  keywords: ["repeat", "rrule", "recurring", "ical", "every week", "schedule", "calendar event"],
  imports: ["RecurrenceEditor"],
  usage:
    'export function Repeats() {\n  return <RecurrenceEditor name="repeats" start="2026-12-24" defaultValue="FREQ=WEEKLY;BYDAY=TH" />;\n}',
  examples: [
    "recurrence-editor-basic",
    "recurrence-editor-short",
    "recurrence-editor-limits",
    "recurrence-editor-foreign",
  ],
  exampleTitles: {
    "recurrence-editor-basic": "Below a start",
    "recurrence-editor-short": "In a select",
    "recurrence-editor-limits": "At most a year",
    "recurrence-editor-foreign": "From another app",
  },
  notes: [
    {
      id: "start",
      title: "The start leads",
      text: "The choices are made from `start`. 24 December 2026 is a Thursday, the 24th and the fourth Thursday of its month, so these are offered. When the start changes, a rule that came from it moves along: every Thursday becomes every Friday, and `onValueChange` runs. Days that somebody chose apart from the start stay.",
    },
    {
      id: "value",
      title: "The text of a rule",
      text: "The value is what iCalendar calls an RRULE, such as `FREQ=MONTHLY;BYDAY=-1FR`, without the name in front. Keep it beside the start. The Recurrence lib lists its dates and says it as a sentence, on a server too.",
    },
    {
      id: "foreign",
      title: "Rules that say more",
      text: "iCalendar knows rules that no form of a sensible length can show, such as the last weekday of a month. Such a rule is shown as its text and kept untouched. Only a press on Replace puts a plain one in its place.",
    },
    {
      id: "limits",
      title: "An end that has to be",
      text: "With `maxUntil` or `maxCount` no rule goes on for ever: a new one ends at the limit, and somebody can only choose an earlier end. Check it on the server as well, where the text arrives.",
    },
  ],
  props: [
    {
      component: "RecurrenceEditor",
      rows: { ...value, ...rows, ...editorRows },
      inherits: {
        text: "aria-label names the group, and every other prop goes to the frame. It takes the props of",
        label: "a div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
    {
      component: "RecurrenceSelect",
      description: "The common rules in a select, and Custom… for the editor in a dialog.",
      rows: { ...value, ...rows },
      inherits: {
        text: "It takes the props of",
        label: "a button",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button",
      },
    },
  ],
  variants: {
    axes: {
      anatomy: ["editor", "select"],
      frequency: ["daily", "weekly", "monthly", "yearly"],
      size: ["sm", "md"],
      state: ["default", "disabled", "read-only", "foreign"],
    },
    except: [
      { when: { anatomy: ["select"], state: ["read-only"] }, why: "A select has no such state." },
      {
        when: { frequency: ["daily", "monthly", "yearly"], state: ["foreign"] },
        why: "A rule that isn't understood has no frequency to show.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves from field to field." },
    { keys: "Up or Down", action: "Changes a number, or what is chosen in a select." },
    { keys: "Space or Enter", action: "Switches a weekday on or off, or opens a select." },
  ],
  accessibility:
    "A group named “Repeats”, or by your `aria-label`. Each field has its visible label as its name, and each weekday its whole name. After a change the new sentence is said once, half a second later. In a right-to-left page the arrow keys on the weekdays need DirectionProvider around it.",
  motion: null,
  size: {
    limit: 5200,
    why: "A form of up to six fields, each with what it means for the rule, the short form with its dialog, and rules that move along with their start.",
  },
} as const satisfies Item;
