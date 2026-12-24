import type {
  PeriodPickerContentProps,
  PeriodPickerProps,
  PeriodPickerTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import {
  pickerContentRows,
  pickerControlRows,
  pickerMotion,
  pickerOpenRows,
  pickerSettingsRows,
} from "../shared/date-pickers.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const pickerRows: PropDocs<PeriodPickerProps> = {
  value: {
    type: "PeriodPickerValue",
    description:
      'The period, when you keep it yourself: { preset: "last-30-days", compare: "previous-period" }, or start and end in place of the preset.',
  },
  defaultValue: {
    type: "PeriodPickerValue",
    default: '{ preset: "last-30-days" }',
    description: "The period at the start.",
  },
  onValueChange: {
    type: "(value: PeriodPickerValue) => void",
    description: "Runs once, when “Apply” is pressed and something has changed.",
  },
  presets: {
    type: "readonly DatePresetOption[]",
    default: "dateRangePresets",
    description: "What can be chosen beside dates. Give the same list to resolvePeriod.",
  },
  compareOptions: {
    type: 'readonly ("previous-period" | "previous-year" | "same-weekdays" | "custom")[]',
    default: '["previous-period", "previous-year", "same-weekdays"]',
    description:
      "The ways to compare, in their order. “custom” is two dates to type. An empty list takes the comparison away.",
  },
  showBuckets: {
    type: "boolean",
    default: "false",
    description:
      "Offers hours, days, weeks and months as the step of a chart, but only those with 2 to 400 points. The value then has a bucket.",
  },
  min: {
    type: "PlainDate",
    description:
      "The first day there are numbers of. A comparison that begins before is off, and isn't applied.",
  },
  max: {
    type: "PlainDate | null",
    description: "The last day. Default: today, or yesterday with completeDays. null for none.",
  },
  completeDays: {
    type: "boolean",
    default: "false",
    description:
      "Leaves today out of the last 7 days and the like, as its numbers aren't complete.",
  },
  fiscalYearStart: {
    type: "number",
    default: "1",
    description: "The month a year begins with, 1 to 12, for quarters and years.",
  },
  disabled: pickerControlRows.disabled,
  ...pickerOpenRows,
  ...pickerSettingsRows,
  labels: {
    type: "Partial<PeriodPickerLabels>",
    description:
      "Your own words: period, choosePeriod, custom, compare, comparisons, versus, comparedWith, comparison, nothingBefore, overlap, partial, bucket and buckets, and those of Range Calendar and DateSettingsProvider.",
  },
  children: { type: "ReactNode", description: "A PeriodPickerTrigger and a PeriodPickerContent." },
};

const triggerRows: PropDocs<PeriodPickerTriggerOwnProps> = {
  layout: {
    type: '"one-line" | "two-lines"',
    default: '"one-line"',
    description:
      "Everything in one line, or the comparison below the period. Where one line has no room, the comparison goes below by itself.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of one line: 32, 40 or 44px, as Input's.",
  },
  variant: fieldVariantRow,
  icon: {
    type: "ReactNode",
    default: "<CalendarIcon />",
    description: "Stands before the period. null for none.",
  },
};

const contentRows: PropDocs<
  Pick<PeriodPickerContentProps, "side" | "sideOffset" | "align" | "container">
> = pickerContentRows;

export default {
  kind: "component",
  id: "period-picker",
  title: "Period Picker",
  description: "A report's period with its comparison: last 30 days against the 30 days before.",
  category: "dates",
  keywords: [
    "date range",
    "compare",
    "comparison",
    "previous period",
    "year over year",
    "dashboard filter",
    "analytics",
    "reporting period",
  ],
  imports: ["PeriodPicker", "PeriodPickerContent", "PeriodPickerTrigger"],
  usage:
    'export function ReportPeriod() {\n  return (\n    <PeriodPicker defaultValue={{ preset: "last-30-days", compare: "previous-period" }}>\n      <PeriodPickerTrigger />\n      <PeriodPickerContent />\n    </PeriodPicker>\n  );\n}',
  examples: ["period-picker-dashboard", "period-picker-shop", "period-picker-bucket"],
  exampleTitles: {
    "period-picker-shop": "Saturdays against Saturdays",
    "period-picker-bucket": "The step of a chart",
  },
  notes: [
    {
      id: "meaning",
      title: "The value keeps what was meant",
      text: "Saved as dates, “last 30 days” is stale tomorrow, and a shared link shows something else than it says. So the value holds the preset's id, and `resolvePeriod` makes dates of it when the numbers are fetched, in the browser or on a server: `current` and `previous` for the query, `days`, and `partial` while the period is still running. Dates that somebody picks in the calendar stay dates.",
      code: 'const { current, previous } = resolvePeriod(value, "2026-12-24") ?? {};',
    },
    {
      id: "comparisons",
      title: "What is compared",
      text: "The period before 1 to 24 December is 1 to 24 November, and that before a whole March is all of February. Other dates are compared with as many days before them. “Same weekdays” goes back 52 weeks, so that a shop's Saturdays meet Saturdays.",
    },
    {
      id: "partial",
      title: "Today isn't over",
      text: "A period that ends today has a last point that is too low, and every chart seems to end with a fall. The popup says so. In your chart draw that point apart where `partial` is true, or leave today out with `completeDays`, here and in `resolvePeriod`.",
    },
    {
      id: "server",
      title: "On a server",
      text: "A server doesn't know the reader's day, so its HTML has a preset's name without dates, and they come with the page's script. Dates that somebody picked are there at once. Give `now` and `timeZone` to have them there too.",
    },
  ],
  props: [
    { component: "PeriodPicker", rows: pickerRows },
    {
      component: "PeriodPickerTrigger",
      rows: triggerRows,
      inherits: {
        text: "className goes to the frame, and every other prop to the button. It takes the props of",
        label: "a button",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button",
      },
    },
    {
      component: "PeriodPickerContent",
      rows: contentRows,
      inherits: everyPropOf("popover", "Base UI Popover"),
    },
  ],
  variants: {
    axes: {
      compare: ["off", "on"],
      layout: ["one-line", "two-lines"],
      size: ["sm", "md", "lg"],
      state: ["default", "open", "disabled"],
    },
    except: [
      {
        when: { compare: ["off"], layout: ["two-lines"] },
        why: "The second line is the comparison.",
      },
      {
        when: { state: ["open"], size: ["sm", "lg"] },
        why: "The popup is the same at every size of the button.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter, Space or Arrow Down", action: "On the button, opens the popup." },
    {
      keys: "Arrow keys",
      action:
        "Move through the presets and the comparisons, or by a day or a week in the calendar.",
    },
    { keys: "Tab", action: "Goes round the parts of the popup." },
    {
      keys: "Escape",
      action: "Closes the popup, drops what isn't applied, and gives the focus back.",
    },
  ],
  accessibility:
    "The button is a combobox named “Period”, or by the FieldLabel of a Field around it, and its value is everything it shows: “Last 30 days, 25 Nov – 24 Dec 2026, compared with 26 Oct – 24 Nov”. The popup is a dialog. The comparisons are radio buttons with their dates as descriptions, or with the reason why one is off. A day of the comparison says so in the calendar, where a dot marks it.",
  motion: pickerMotion,
  size: {
    limit: 4600,
    why: "The button's sentence, the calendar with its presets, the comparison and the steps, which share one draft.",
  },
} as const satisfies Item;
