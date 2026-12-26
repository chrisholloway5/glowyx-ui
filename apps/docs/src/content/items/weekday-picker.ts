import type { WeekdayPickerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs, PropRow } from "../types.ts";

const selection = {
  multiple: {
    type: "boolean",
    default: "true",
    description: "false takes one day, and value is a number or null then.",
  },
  value: {
    type: "Weekday[] | Weekday | null",
    description:
      "The days, when you keep them yourself: 0 is Sunday and 6 Saturday, in every language.",
  },
  defaultValue: {
    type: "Weekday[] | Weekday | null",
    description: "What it starts with, and goes back to when its form resets.",
  },
  onValueChange: {
    type: "(value) => void",
    description: "Called with the days, always from 0 to 6, or with the one day.",
  },
} as const satisfies Record<string, PropRow>;

const rows: PropDocs<WeekdayPickerOwnProps> = {
  dayStyle: {
    type: '"narrow" | "short" | "long"',
    default: '"short"',
    description:
      "How the days are written: M, Mon or Monday. Narrow letters are the same for two days in many languages.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The height: 32, 40 or 44px." },
  weekStartsOn: {
    type: "0 | 1 | 2 | 3 | 4 | 5 | 6",
    description: "The day that is drawn first. The values stay the same. Without it, the locale's.",
  },
  shortcuts: {
    type: "boolean",
    default: "false",
    description:
      "Adds buttons for the weekdays, the weekend and every day. Not for a picker that takes one day.",
  },
  isDayDisabled: {
    type: "(day: Weekday) => boolean",
    description: "Rules out some days. The shortcuts leave them as they are too.",
  },
  name: {
    type: "string",
    description:
      'Sent with the form, one value for each day: "1" for Monday. In a Field, set it there.',
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: {
    type: "boolean",
    default: "false",
    description: "Holds the form back without a day, and keeps the last day on.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes it out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "The days can be read and are sent, but not changed.",
  },
  invalid: {
    type: "boolean",
    default: "false",
    description: "Marks it as wrong. In a Field, use the Field's invalid.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the days. Without it, a DateSettingsProvider's, else en-US until the page is hydrated and the reader's own after that.",
  },
  labels: {
    type: "Partial<WeekdayPickerLabels>",
    description:
      "Your own words: weekdays, weekend and everyDay for the shortcuts, and lastDay, why the last day stays on.",
  },
};

export default {
  kind: "component",
  id: "weekday-picker",
  title: "Weekday Picker",
  description: "Seven small buttons to choose days of the week, for alarms, shifts and repeats.",
  category: "dates",
  keywords: ["days of week", "repeat on", "recurrence", "alarm", "rota", "schedule", "weekdays"],
  imports: ["Field", "FieldLabel", "WeekdayPicker"],
  usage:
    'export function RepeatOn() {\n  return (\n    <Field name="days">\n      <FieldLabel>Repeat on</FieldLabel>\n      <WeekdayPicker defaultValue={[1, 2, 3, 4, 5]} />\n    </Field>\n  );\n}',
  examples: ["weekday-picker-basic", "weekday-picker-shortcuts", "weekday-picker-single"],
  exampleTitles: {
    "weekday-picker-basic": "An alarm",
    "weekday-picker-shortcuts": "With shortcuts",
    "weekday-picker-single": "One day",
  },
  notes: [
    {
      id: "values",
      title: "What the numbers mean",
      text: "0 is Sunday and 6 is Saturday, as `getDay()` counts them. Where a week begins on Monday the days are drawn in another order, and the values stay the same. So you can store them and show them to somebody in another country.",
    },
    {
      id: "last",
      title: "The last day",
      text: "With `required`, a press on the only day that is on changes nothing, and a line below says why. An alarm without a day never rings, so it is better switched off by a switch of its own.",
    },
    {
      id: "weekend",
      title: "Whose weekend",
      text: "The shortcuts take the weekend from the locale: Friday and Saturday in Egypt, Sunday alone in India. Set `weekend` on DateSettingsProvider where your app knows better. The marked shortcut is the one whose days are exactly those chosen.",
    },
  ],
  props: [
    {
      component: "WeekdayPicker",
      rows: { ...selection, ...rows },
      inherits: {
        text: "aria-label names the days, and every other prop goes to the frame. It takes the props of",
        label: "a div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
  ],
  variants: {
    axes: {
      dayStyle: ["short", "narrow", "long"],
      size: ["sm", "md", "lg"],
      selection: ["multiple", "single"],
      state: ["default", "chosen", "disabled", "read-only", "invalid"],
    },
    except: [
      {
        when: { dayStyle: ["narrow", "long"], state: ["read-only", "invalid"] },
        why: "These states are the same whatever is written on the days.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the days, on to the shortcuts, and out." },
    { keys: "Arrow keys", action: "Move from day to day. With one day only they choose it too." },
    {
      keys: "Home or End",
      action: "Moves to the first or the last day, when several can be chosen.",
    },
    { keys: "Space or Enter", action: "Switches the day on or off, or presses the shortcut." },
  ],
  accessibility:
    "A group with the name, hint and error of its Field, in which each day is a toggle button. With `multiple={false}` it is a radio group. Each day is named by its whole name, “Monday”, whatever is written on it. Without a Field, give it an `aria-label`. A right-to-left page needs DirectionProvider around it as well as `dir`, or the arrow keys run the wrong way.",
  motion: "The colours change over 150 ms, and at once with reduced motion.",
  size: {
    limit: 3500,
    why: "Toggles for several days and radio buttons for one, both with their looks in forced colours, three shortcuts, and the last day that stays on.",
  },
  variables: [
    {
      name: "--glowyx-weekday-picker-height",
      default: "2.5rem",
      description: "How high a day is.",
      part: "weekday-picker-day",
    },
    {
      name: "--glowyx-weekday-picker-fill",
      type: "color",
      default: "var(--primary)",
      description: "The day that is chosen. Its name stays `--primary-foreground`.",
      part: "weekday-picker-day",
    },
  ],
} as const satisfies Item;
