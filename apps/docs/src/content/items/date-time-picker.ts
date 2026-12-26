import type {
  DateTimePickerContentOwnProps,
  DateTimePickerFieldOwnProps,
  DateTimePickerProps,
  DateTimePickerTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import {
  pickerControlRows,
  pickerKeys,
  pickerMotion,
  pickerOpenRows,
  pickerSettingsRows,
} from "../shared/date-pickers.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const pickerRows: PropDocs<DateTimePickerProps> = {
  value: {
    type: "string | null",
    description:
      'The value, when you keep it yourself. Without a time zone it is what a clock shows, "2026-12-24T14:30". With one it is a moment, "2026-12-24T14:30:00Z". null is empty.',
  },
  defaultValue: {
    type: "string | null",
    description: "What it starts with, and goes back to when its form resets.",
  },
  onValueChange: {
    type: "(value: string | null) => void",
    description:
      "Runs with a whole date and time, typed or chosen, and with null when the picker is emptied.",
  },
  min: {
    type: "string | null",
    description:
      "The first moment allowed, written as the value is, or a day. On its day only the times before it are off.",
  },
  max: {
    type: "string | null",
    description:
      "The last moment allowed, written as the value is, or a day, which counts with all its hours.",
  },
  step: {
    type: "number",
    default: "15",
    description:
      "How many minutes lie between two times on offer. Others can still be typed. Below 15 the panel has columns.",
  },
  granularity: {
    type: '"minute" | "second"',
    default: '"minute"',
    description: 'What a time ends with. With "second" the value is "2026-12-24T14:30:05".',
  },
  defaultTime: {
    type: "string",
    description:
      'The time a day gets when it is pressed first. Default: the next step from now for today, else "09:00". Where the limits rule it out, the nearest that is free.',
  },
  isDateDisabled: {
    type: "DateMatcher",
    description: "Days that can't be taken: a function, or a list of days and ranges.",
  },
  isTimeDisabled: {
    type: "(time: string, date: string) => boolean",
    description: 'Rules out some times, also when they are typed. It gets "14:30" and its day.',
  },
  timeZone: {
    type: "string",
    description:
      'Whose clock it shows, such as "Europe/London". The value is a moment then, and the zone\'s short name stands in the field.',
  },
  defaultTimeZone: {
    type: "string",
    description: "The zone at the start, when people may change it and you don't keep it yourself.",
  },
  onTimeZoneChange: {
    type: "(timeZone: string) => void",
    description:
      "Runs when another zone is chosen. onValueChange runs after it, if the moment moves too.",
  },
  showTimeZoneSelect: {
    type: "boolean",
    default: "false",
    description: "Lets people choose the zone, below the times. It needs a zone to start from.",
  },
  keepWallTime: {
    type: "boolean",
    default: "true",
    description:
      "Another zone keeps the time on the clock and moves the moment. false keeps the moment and shows what the clock says there.",
  },
  needsConfirm: {
    type: "boolean",
    default: "false",
    description:
      "What is chosen in the panel counts only once “Apply” is pressed. Escape, “Cancel” and a press outside drop it.",
  },
  name: { type: "string", description: "The name the value is submitted under." },
  ...pickerControlRows,
  ...pickerOpenRows,
  locale: pickerSettingsRows.locale,
  weekStartsOn: pickerSettingsRows.weekStartsOn,
  hourCycle: {
    type: "12 | 24",
    description: "A clock with AM and PM, or one to 23. Default: the locale's.",
  },
  now: pickerSettingsRows.now,
  labels: {
    type: "Partial<DateTimePickerLabels>",
    description:
      "Your own words: choose, change, times, noTimes, now, done, timeZone, twice, timeInZone, moved, incomplete, impossible, tooEarly, tooLate, dateUnavailable and timeUnavailable, and those of DateSettingsProvider, such as clear, apply and cancel.",
  },
  children: {
    type: "ReactNode",
    description:
      "A DateTimePickerField or a DateTimePickerTrigger, and a DateTimePickerContent. Or a DateTimePickerContent with inline alone.",
  },
};

const sizeRow = {
  type: '"sm" | "md" | "lg"',
  default: '"md"',
  description: "The height: 32, 40 or 44px, as Input's.",
} as const;

const fieldRows: PropDocs<DateTimePickerFieldOwnProps> = {
  size: sizeRow,
  variant: fieldVariantRow,
  prefix: { type: "ReactNode", description: "Stands before the date, such as an icon." },
  clearable: {
    type: "boolean",
    default: "false",
    description: "Shows a button that empties the field.",
  },
  onInvalid: {
    type: '(reason: "incomplete" | "impossible" | "too-early" | "too-late" | "unavailable") => void',
    description:
      "Called when the focus leaves the field, or Enter is pressed, and what stands there can't be used.",
  },
  inputRef: {
    type: "Ref<HTMLInputElement>",
    description: "The first part, to focus the field from code.",
  },
  autoFocus: {
    type: "boolean",
    description: "Puts the focus in the first part when the field appears.",
  },
};

const triggerRows: PropDocs<DateTimePickerTriggerOwnProps> = {
  dateStyle: {
    type: '"short" | "medium" | "long" | "full"',
    default: '"medium"',
    description:
      "How the day is written: 24/12/2026, 24 Dec 2026, 24 December 2026, or with its weekday.",
  },
  clearable: {
    type: "boolean",
    default: "false",
    description: "Shows a button that empties the picker.",
  },
  placeholder: {
    type: "ReactNode",
    default: '"Choose date and time"',
    description: "What shows while there is no value.",
  },
  icon: {
    type: "ReactNode",
    default: "<CalendarIcon />",
    description: "Stands before the value. null for none.",
  },
  align: {
    type: '"start" | "end"',
    default: '"start"',
    description: "Where the text stands in the button.",
  },
  size: sizeRow,
  variant: fieldVariantRow,
  children: {
    type: "(value: string) => ReactNode",
    description: "Writes the value your own way. It isn't called while there is none.",
  },
};

const contentRows: PropDocs<DateTimePickerContentOwnProps> = {
  inline: {
    type: "boolean",
    default: "false",
    description:
      "Draws the panel in the page. It is the whole control then: leave the field and the button out.",
  },
  times: {
    type: '"list" | "columns"',
    description:
      "One list of times, or columns of hours and minutes. Default: a list for steps of 15 minutes or more, else columns.",
  },
  showNow: {
    type: "boolean",
    default: "true",
    description: "Shows a button that takes the present time, cut to the step.",
  },
  showClear: {
    type: "boolean",
    description:
      "Shows a button that empties the picker. Default: true, and false when it is required.",
  },
  children: { type: "ReactNode", description: "Stands below the times, above the buttons." },
};

export default {
  kind: "component",
  id: "date-time-picker",
  title: "Date Time Picker",
  description: "A day and a time in one field, with the time zone when it matters.",
  category: "dates",
  keywords: [
    "datetime",
    "datetime-local",
    "schedule",
    "appointment",
    "publish date",
    "meeting time",
    "time zone",
    "daylight saving",
  ],
  imports: [
    "DateTimePicker",
    "DateTimePickerContent",
    "DateTimePickerField",
    "Field",
    "FieldLabel",
  ],
  usage:
    'export function PublishAt() {\n  return (\n    <Field>\n      <FieldLabel>Publish at</FieldLabel>\n      <DateTimePicker name="publish">\n        <DateTimePickerField />\n        <DateTimePickerContent />\n      </DateTimePicker>\n    </Field>\n  );\n}',
  examples: [
    "date-time-picker-basic",
    "date-time-picker-limits",
    "date-time-picker-zone",
    "date-time-picker-clock-change",
    "date-time-picker-inline",
  ],
  exampleTitles: {
    "date-time-picker-limits": "Opening hours",
    "date-time-picker-zone": "A call in another city",
    "date-time-picker-clock-change": "The hour that comes twice",
    "date-time-picker-inline": "In the page",
  },
  notes: [
    {
      id: "clock-or-moment",
      title: "What a clock shows, or a moment",
      text: 'Without `timeZone` the value is what stands on a clock: `"2026-12-24T14:30"`. That is right for a shop\'s opening or an alarm, which are at half past two wherever one is. When people in several places mean the same moment, give the picker a `timeZone`. It then takes and gives moments, `"2026-12-24T14:30:00Z"`, and shows them on the clock of that zone. Keep the zone beside the moment on your server if the plan is made far ahead, as governments change their clocks.',
    },
    {
      id: "wrong-form",
      title: "The wrong kind of value",
      text: "A value without a zone is refused by a picker that has one, and a moment by one that has none: the picker stays empty, and the console says in development how to convert it. A guess would be right on your computer and an hour off for somebody else.",
      code: 'toInstant("2026-12-24T14:30", "Europe/London"); // "2026-12-24T14:30:00.000Z"\ntoWallTime("2026-12-24T14:30:00Z", "Europe/London"); // "2026-12-24T14:30"',
    },
    {
      id: "clock-changes",
      title: "When the clocks change",
      text: "In spring an hour is left out. Its times can't be chosen in the panel, and one that is typed is moved on, with a sentence that says so. In autumn an hour comes twice: the panel then asks which of the two is meant, and the field shows the offset, such as GMT+2, in place of the zone's name. A typed time means the first.",
    },
    {
      id: "first-press",
      title: "One press is a whole value",
      text: "A day that is pressed keeps the time that is there. Without one it takes `defaultTime`, or the next step from now if the day is today, else 09:00. So a form never gets half a value. The popup stays open for the time, and closes once one is chosen from the list.",
    },
  ],
  props: [
    { component: "DateTimePicker", rows: pickerRows },
    {
      component: "DateTimePickerField",
      rows: fieldRows,
      inherits: {
        text: "Every other prop, and ref, goes to the frame. It takes those of",
        label: "a div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
    {
      component: "DateTimePickerTrigger",
      rows: triggerRows,
      inherits: {
        text: "className goes to the frame, and every other prop to the button. It takes the props of",
        label: "a button",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button",
      },
    },
    {
      component: "DateTimePickerContent",
      rows: contentRows,
      inherits: everyPropOf("popover", "Base UI Popover"),
    },
  ],
  variants: {
    axes: {
      anatomy: ["field", "button", "list", "columns"],
      zone: ["none", "shown"],
      size: ["sm", "md", "lg"],
      state: ["default", "filled", "disabled", "invalid"],
    },
    except: [
      {
        when: { anatomy: ["list", "columns"], size: ["sm", "lg"] },
        why: "The panel is the same at every size of the field.",
      },
      {
        when: { anatomy: ["button"], zone: ["shown"], state: ["default"] },
        why: "Without a value the button names no zone.",
      },
    ],
  },
  keyboard: [
    { keys: "Alt + Arrow Down", action: "In the field, opens the panel." },
    ...pickerKeys.slice(1),
    { keys: "Enter or Space", action: "Chooses the day, or the time and closes the popup." },
    { keys: "0 to 9", action: "In the times, goes to what begins with them: 1430 finds 14:30." },
    { keys: "Escape", action: "Closes the popup and gives the focus back." },
  ],
  accessibility:
    "The field is one group of spinbuttons, from the day to AM or PM, named by its FieldLabel and described by the zone. The popup is a dialog named “Choose date and time”, and the focus begins on the chosen day or on today. Tab goes on to the times, a listbox named with the day: “Times on 24 December 2026”. A time that is moved on, and the question which of two equal hours is meant, are said politely as well as shown. With `inline` the panel is a group with the FieldLabel's name.",
  motion: pickerMotion,
  size: {
    limit: 7000,
    why: "It is a field, a button, a popup and a panel in the page around one value, with and without a time zone.",
  },
  variables: [
    {
      name: "--glowyx-date-time-picker-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the frame, where the calendar stands in the page.",
      part: "date-time-picker-inline",
    },
  ],
} as const satisfies Item;
