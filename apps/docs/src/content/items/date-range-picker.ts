import type {
  DateRangePickerCalendarProps,
  DateRangePickerContentProps,
  DateRangePickerFieldProps,
  DateRangePickerFooterOwnProps,
  DateRangePickerProps,
  DateRangePickerTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { calendarRows } from "../shared/calendars.ts";
import {
  pickerContentRows,
  pickerControlRows,
  pickerKeys,
  pickerMotion,
  pickerOpenRows,
  pickerSettingsRows,
} from "../shared/date-pickers.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const sizeRow = {
  type: '"sm" | "md" | "lg"',
  default: '"md"',
  description: "The height: 32, 40 or 44px, as Input's.",
} as const satisfies PropRow;

const pickerRows: PropDocs<DateRangePickerProps> = {
  value: {
    type: "DateRange | null",
    description:
      'The range, when you keep it yourself: { start: "2026-12-24", end: "2026-12-28" }. null is none.',
  },
  defaultValue: {
    type: "DateRange | null",
    description: "The range at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: DateRange | null) => void",
    description:
      "Runs once for a whole range, typed or chosen, and with null when the picker is emptied. Half a range isn't told, but with allowOpen.",
  },
  granularity: {
    type: '"day" | "minute"',
    default: '"day"',
    description:
      'What the dates end with. "minute" gives "2026-12-24T14:30", and two times below the calendar.',
  },
  defaultTimes: {
    type: "readonly [start: PlainTime, end: PlainTime]",
    default: '["00:00", "23:59"]',
    description: "The times that a range chosen in the calendar begins with.",
  },
  minuteStep: {
    type: "number",
    default: "1",
    description: "How many minutes the arrow keys add. Others can still be typed.",
  },
  min: {
    type: "string | null",
    description: "The first date allowed. An earlier one can be typed and is then wrong.",
  },
  max: { type: "string | null", description: "The last date allowed." },
  minDays: {
    type: "number",
    description: "How many days a range has at least, with both its ends.",
  },
  maxDays: {
    type: "number",
    description: "How many days a range has at most, with both its ends.",
  },
  isDateDisabled: {
    type: "RangeDateMatcher",
    description:
      "Days that can't be chosen: a list of days and ranges, or a function. That one also gets the end chosen first as anchor.",
  },
  acrossDisabled: {
    type: "boolean",
    default: "false",
    description: "A range may run over days that can't be chosen.",
  },
  allowOpen: {
    type: "boolean",
    default: "false",
    description: "One date alone is a range too: “from 1 January”. The other one is null.",
  },
  locked: {
    type: '"start" | "end"',
    description: "A date that stays as it is while the other can be changed.",
  },
  needsConfirm: {
    type: "boolean",
    description:
      "What is chosen in the popup counts only once “Apply” is pressed. Default: false, and true with presets, with times and with allowOpen.",
  },
  names: {
    type: "readonly [start: string, end: string]",
    description: "The names the start and the end are submitted under.",
  },
  ...pickerControlRows,
  ...pickerOpenRows,
  ...pickerSettingsRows,
  hourCycle: {
    type: "12 | 24",
    description: "A clock with AM and PM, or one to 23. Default: the locale's.",
  },
  labels: {
    type: "Partial<DateRangePickerLabels>",
    description:
      "Your own words: chooseDates, changeDates, noDate, noEnd, startTime, endTime and reversed, and those of Range Calendar and DateSettingsProvider. The sentences about a typed range are labels of DateRangePickerField.",
  },
  children: {
    type: "ReactNode",
    description:
      "A DateRangePickerField or a DateRangePickerTrigger, and a DateRangePickerContent.",
  },
};

const fieldRows: PropDocs<
  Pick<DateRangePickerFieldProps, "size" | "variant" | "clearable" | "showLength" | "labels">
> = {
  size: sizeRow,
  variant: fieldVariantRow,
  clearable: {
    type: "boolean",
    default: "false",
    description: "Shows a button that empties the field.",
  },
  showLength: {
    type: "boolean",
    default: "false",
    description: "Writes how long the range is behind it, such as “5 days”.",
  },
  labels: {
    type: "Partial<DateRangeFieldLabels>",
    description: "Your own sentences for what is wrong with a typed range.",
  },
};

const triggerRows: PropDocs<DateRangePickerTriggerOwnProps> = {
  dateStyle: {
    type: '"short" | "medium" | "long" | "full"',
    default: '"medium"',
    description:
      "How the dates are written. What both share is written once: “24–28 Dec 2026” with medium.",
  },
  clearable: {
    type: "boolean",
    default: "false",
    description: "Shows a button that empties the picker.",
  },
  placeholder: {
    type: "ReactNode",
    default: '"Choose dates"',
    description: "What shows while there is no range.",
  },
  icon: {
    type: "ReactNode",
    default: "<CalendarIcon />",
    description: "Stands before the range. null for none.",
  },
  align: {
    type: '"start" | "end"',
    default: '"start"',
    description: "Where the text stands in the button.",
  },
  size: sizeRow,
  variant: fieldVariantRow,
  children: {
    type: "(range: DateRange) => ReactNode",
    description: "Writes the range your own way. It isn't called while there is none.",
  },
};

const contentRows: PropDocs<
  Pick<
    DateRangePickerContentProps,
    "presets" | "children" | "side" | "sideOffset" | "align" | "container"
  >
> = {
  presets: {
    type: "boolean | readonly DatePresetOption[]",
    default: "false",
    description:
      "Ready periods beside the calendar, or as a row above it on a narrow page: true for all of dateRangePresets, or a list of some or your own.",
  },
  children: {
    type: "ReactNode",
    description:
      "Your own arrangement of a DateRangePickerCalendar, DatePresets and a DateRangePickerFooter.",
  },
  ...pickerContentRows,
};

const shownRows: PropDocs<
  Pick<DateRangePickerCalendarProps, "months" | "caption" | "marks" | "showWeekNumbers">
> = {
  months: {
    type: "number",
    description: "How many months are shown. Default: 2 where the page has room for them, else 1.",
  },
  caption: calendarRows.caption,
  marks: calendarRows.marks,
  showWeekNumbers: calendarRows.showWeekNumbers,
};

const footerRows: PropDocs<DateRangePickerFooterOwnProps> = {
  showClear: {
    type: "boolean",
    description:
      "Shows a button that empties the picker. Default: true, and false when it is required or an end is locked.",
  },
};

export default {
  kind: "component",
  id: "date-range-picker",
  title: "Date Range Picker",
  description: "A first and a last day in one field, with two months and ready periods.",
  category: "dates",
  keywords: [
    "daterangepicker",
    "start and end date",
    "check-in",
    "booking",
    "stay",
    "from to",
    "presets",
    "last 30 days",
  ],
  imports: [
    "DateRangePicker",
    "DateRangePickerContent",
    "DateRangePickerField",
    "Field",
    "FieldLabel",
  ],
  usage:
    'export function Stay() {\n  return (\n    <Field>\n      <FieldLabel>Your stay</FieldLabel>\n      <DateRangePicker names={["from", "to"]}>\n        <DateRangePickerField />\n        <DateRangePickerContent />\n      </DateRangePicker>\n    </Field>\n  );\n}',
  examples: [
    "date-range-picker-basic",
    "date-range-picker-presets",
    "date-range-picker-open-ended",
    "date-range-picker-with-times",
    "date-range-picker-in-a-form",
  ],
  exampleTitles: {
    "date-range-picker-presets": "A report's period",
    "date-range-picker-open-ended": "Without an end",
    "date-range-picker-with-times": "Days and times",
    "date-range-picker-in-a-form": "Two names in a form",
  },
  notes: [
    {
      id: "one-end",
      title: "Changing one end",
      text: "Who stays a night longer shouldn't choose the first day again. A press on one date in the field while the calendar is open, or on one in the footer, changes that end alone: it is underlined, and the old day keeps a dot. Without that, a press begins a new range.",
    },
    {
      id: "apply",
      title: "At once, or on Apply",
      text: "A plain range counts with its second press, and the popup closes. With `presets`, times or `allowOpen` people try more than one thing, so there “Apply” ends it, and Escape, “Cancel” or a press outside drops the rest. `needsConfirm` says it either way. The field shows what counts, never the draft, so a form can't send half a range.",
    },
    {
      id: "presets",
      title: "Saving a preset",
      text: "The value is two dates. A report that says “last 30 days” tomorrow too has to keep the preset's name in place of them: that is what Period Picker does.",
    },
    {
      id: "minutes",
      title: "Times have no zone",
      text: 'With `granularity="minute"` the values are what the clocks on the wall show, such as `2026-12-24T22:00`. Add the zone on your server. The footer counts days that are touched, and not hours, which differ in the night the clocks change.',
    },
  ],
  props: [
    { component: "DateRangePicker", rows: pickerRows },
    {
      component: "DateRangePickerField",
      rows: fieldRows,
      inherits: {
        text: "Takes every prop but the value and what DateRangePicker says already, of",
        label: "Date Range Field",
        href: "/docs/components/date-range-field/",
      },
    },
    {
      component: "DateRangePickerTrigger",
      rows: triggerRows,
      inherits: {
        text: "className goes to the frame, and every other prop to the button. It takes the props of",
        label: "a button",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button",
      },
    },
    {
      component: "DateRangePickerContent",
      rows: contentRows,
      inherits: everyPropOf("popover", "Base UI Popover"),
    },
    {
      component: "DateRangePickerCalendar",
      rows: shownRows,
      inherits: {
        text: "Takes every prop but the value and the limits, which DateRangePicker has, of",
        label: "Range Calendar",
        href: "/docs/components/range-calendar/",
      },
    },
    { component: "DateRangePickerFooter", rows: footerRows },
  ],
  variants: {
    axes: {
      anatomy: ["field", "button"],
      panel: ["calendar", "with-presets", "with-time"],
      size: ["sm", "md", "lg"],
      state: ["default", "filled", "open", "disabled", "read-only", "invalid"],
    },
    except: [
      {
        when: { anatomy: ["button"], state: ["read-only"] },
        why: "Where a range is only read, there is no reason to take typing away.",
      },
      {
        when: { anatomy: ["button"], panel: ["with-time"] },
        why: "Two times are typed, so the dates beside them are too.",
      },
      {
        when: { state: ["open"], size: ["sm", "lg"] },
        why: "The popup is the same at every size of the field.",
      },
      {
        when: {
          panel: ["with-presets"],
          state: ["default", "filled", "disabled", "read-only", "invalid"],
        },
        why: "Presets are in the popup, and nothing tells of them while it is closed.",
      },
    ],
  },
  keyboard: [
    ...pickerKeys,
    {
      keys: "Enter or Space",
      action: "Chooses the first day, and then the last one, which ends the range.",
    },
    {
      keys: "Escape",
      action: "Closes the popup, drops what isn't applied, and gives the focus back.",
    },
  ],
  accessibility:
    "The field is a group named by its FieldLabel, with a group for each date, “Start date” and “End date”. The popup is a dialog named by the range. After the first press a screen reader hears “Start 24 December 2026. Choose the last day.”, and after the second one, or a preset, the whole range and its days. The two dates in the footer are toggle buttons that say which end comes next. Without a Field, give the field or the button an `aria-label`.",
  motion: pickerMotion,
  size: {
    limit: 4600,
    why: "One end or both, typed or pressed, at once or on Apply, with times and with an end left open: six parts that share one draft.",
  },
} as const satisfies Item;
