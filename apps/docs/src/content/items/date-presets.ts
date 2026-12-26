import type { DatePresetsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const datePresetsProps: PropDocs<DatePresetsOwnProps> = {
  value: {
    type: "DateRange | null",
    description:
      "The dates that are chosen, as { start, end }, when you control them. The preset with the same dates is marked.",
  },
  defaultValue: {
    type: "DateRange | null",
    default: "null",
    description: "The dates at the start, when you don't.",
  },
  onValueChange: {
    type: "(range: DateRange, preset: DatePresetOption) => void",
    description:
      "Runs with the dates of the preset that somebody chose, and the preset. Save its id and not the dates.",
  },
  presets: {
    type: "readonly DatePresetOption[]",
    default: "dateRangePresets",
    description:
      "What can be chosen: some of dateRangePresets, or your own, each with an id, a label and a function of today.",
  },
  preset: {
    type: "string | null",
    description:
      "The id to mark when several have the same dates, such as the one you saved. Without it, that is the one somebody pressed, else the first.",
  },
  orientation: {
    type: '"vertical" | "horizontal"',
    default: '"vertical"',
    description:
      "A list, or chips. On a phone the chips are one row that scrolls sideways, else they wrap.",
  },
  columns: { type: "1 | 2", default: "1", description: "Sets a long list in two columns." },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The height of a row or a chip: sm 28px, md 32px.",
  },
  custom: {
    type: "boolean",
    default: "false",
    description: "Adds an entry that is marked while no preset has the dates.",
  },
  customLabel: { type: "string", default: '"Custom"', description: "The text of that entry." },
  onCustom: {
    type: "() => void",
    description: "Runs when somebody chooses that entry: show your calendar.",
  },
  completeDays: {
    type: "boolean",
    default: "false",
    description:
      "Leaves today out of the last 7 days and the like, and gives the 7 days before it.",
  },
  min: {
    type: "string",
    description:
      "The first day that can be chosen. A preset that begins before it is cut, and one with nothing left can't be chosen.",
  },
  max: { type: "string", description: "The last day that can be chosen." },
  weekStartsOn: {
    type: "0 | 1 | 2 | 3 | 4 | 5 | 6",
    description:
      "The first day of a week, from 0 (Sunday). Default: that of DateSettingsProvider, else the locale's.",
  },
  fiscalYearStart: {
    type: "number",
    default: "1",
    description: "The month a year begins with, 1 to 12, for quarters and years.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the dates a screen reader reads. Default: that of DateSettingsProvider, else the visitor's.",
  },
  timeZone: {
    type: "string",
    description: "Where it is today. Default: that of DateSettingsProvider, else the visitor's.",
  },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server, for the mark in its HTML. Default: that of DateSettingsProvider.",
  },
  label: {
    type: "string",
    default: '"Period"',
    description: "The name of the group, unless aria-label or aria-labelledby names it.",
  },
};

export default {
  kind: "component",
  id: "date-presets",
  title: "Date Presets",
  description: "Ready periods such as the last 7 days, as a list or chips beside a calendar.",
  category: "dates",
  keywords: ["last 7 days", "date range", "quick ranges", "period", "shortcuts", "report filter"],
  imports: ["DatePresets"],
  usage:
    "export function Report() {\n  return <DatePresets onValueChange={({ start, end }) => loadReport(start, end)} />;\n}",
  usageImports: [{ from: "./api", names: ["loadReport"] }],
  clientUsage: true,
  examples: [
    "date-presets-basic",
    "date-presets-chips",
    "date-presets-own",
    "date-presets-single-days",
    "date-presets-saved",
  ],
  exampleTitles: {
    "date-presets-basic": "Periods for a report",
    "date-presets-chips": "Chips, and dates of one's own",
    "date-presets-own": "School terms",
    "date-presets-saved": "A report that keeps the id",
  },
  notes: [
    {
      id: "meaning",
      title: "What the periods mean",
      text: "The last 7 days are today and the six days before it. With `completeDays` they are the seven days before today. This month is the whole month, also the days to come, and Year to date ends today. A week starts on the first day of the reader's week. Two screens that use the same list never disagree.",
    },
    {
      id: "own",
      title: "Your own list",
      text: "Take the ones you need out of `dateRangePresets`, or write your own: `range` or, for a single day, `date` is a function that gets today. To translate a label, map the list.",
      code: 'const presets = [\n  ...dateRangePresets.filter(({ id }) => id !== "last-90-days"),\n  { id: "since-launch", label: "Since launch", range: (today) => ({ start: "2026-03-02", end: today }) },\n];',
    },
    {
      id: "save",
      title: "Save the id",
      text: "The last 7 days are others tomorrow. Keep the preset's `id` in an address or a saved report, and let `resolveDatePreset` give the dates when it is opened. It runs on a server too. Two presets can have the same dates, as This month and Last 30 days on 30 June: pass the saved id as `preset`, and that one is marked.",
      code: "const range = resolveDatePreset(report.period, today, { weekStartsOn: 1 });\n\n<DatePresets value={range} preset={report.period} />",
    },
    {
      id: "midnight",
      title: "A page left open overnight",
      text: "The dates are worked out when somebody presses, so they are right the next morning too. Dates that were chosen the day before stay as they are, and Last 7 days isn't marked any more, because they no longer are.",
    },
  ],
  props: [
    {
      component: "DatePresets",
      rows: datePresetsProps,
      inherits: everyPropOf("radio-group", "Base UI Radio Group"),
    },
  ],
  variants: {
    axes: {
      orientation: ["vertical", "horizontal"],
      size: ["sm", "md"],
      state: ["default", "chosen", "disabled"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the marked preset, or the first, and out of the group." },
    { keys: "Arrow keys", action: "Move to the next or previous preset and choose it." },
    { keys: "Space", action: "Chooses the preset, when none is marked yet." },
  ],
  accessibility:
    "A radio group to a screen reader, named Period unless you name it. The dates that a preset stands for are read as its description. It announces nothing itself: say it where the dates are shown, once. It takes no part in a form: put the dates or the id into a field of your own. A right-to-left page needs DirectionProvider around it as well as `dir`, or the arrow keys of the chips run the wrong way.",
  motion: "The colours fade over 150 ms, and change at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-date-presets-height",
      default: "2rem",
      description: "The least height of a preset.",
      part: "date-presets-item",
    },
    {
      name: "--glowyx-date-presets-fill",
      type: "color",
      default: "var(--primary)",
      description: "The edge and the tint of the preset that is chosen, or the bar beside it.",
      part: ["date-presets-bar", "date-presets-item"],
    },
  ],
} as const satisfies Item;
