import type {
  MonthGridOwnProps,
  MonthPickerContentProps,
  MonthPickerFieldProps,
  MonthPickerOptions,
  MonthPickerProps,
  MonthPickerTriggerProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { alignRow, collisionPaddingRow, containerRow, sideRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

type Choice = Pick<
  MonthPickerProps,
  "range" | "value" | "defaultValue" | "onValueChange" | "name" | "names"
>;

const pickerRows: PropDocs<
  Choice & MonthPickerOptions & Pick<MonthPickerProps, "open" | "defaultOpen" | "onOpenChange">
> = {
  unit: {
    type: '"month" | "quarter" | "year"',
    default: '"month"',
    description: "What a tile is.",
  },
  range: {
    type: "boolean",
    default: "false",
    description: "Chooses a first and a last one. The value is then an object with start and end.",
  },
  value: {
    type: "string | DateRange | null",
    description:
      'The value, when you keep it yourself: "2026-12", "2026-Q4" or "2026", and with range { start, end }. null is empty.',
  },
  defaultValue: {
    type: "string | DateRange | null",
    description: "What it starts with, and goes back to when its form resets.",
  },
  onValueChange: {
    type: "(value) => void",
    description:
      "Called with each new value, and with null when it is emptied. A range is given out when both ends are chosen, the earlier one first.",
  },
  min: {
    type: "string | null",
    description:
      'The first one allowed, as a month, a quarter, a year or a day. The month a day is in can be chosen: "2024-03-17" allows March 2024.',
  },
  max: { type: "string | null", description: "The last one allowed, in the same way." },
  isDisabled: {
    type: "(value: string) => boolean",
    description:
      'Rules out some of them. It gets a value such as "2026-12". A range can\'t run over one that is ruled out.',
  },
  fiscalYearStart: {
    type: "number",
    default: "1",
    description:
      'The month in which quarters and years begin, 1 to 12. With 4, "2026-Q1" is April to June and the year is written 2026/27.',
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of the field and of a tile: 32, 40 or 44px.",
  },
  name: { type: "string", description: "The name the value is submitted under." },
  names: {
    type: "[start: string, end: string]",
    description: "The names the two ends of a range are submitted under, in place of name.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: { type: "boolean", default: "false", description: "Refuses an empty value." },
  disabled: { type: "boolean", default: "false", description: "Takes it out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "It can be read, focused and submitted but not changed, and nothing opens.",
  },
  invalid: {
    type: "boolean",
    default: "false",
    description: "Marks it as wrong, whatever is in it. In a Field, use the Field's invalid.",
  },
  open: {
    type: "boolean",
    description: "Whether the grid is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it starts open, when you don't control it.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when it opens or closes.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the months. Without it, a DateSettingsProvider's, else en-US until the page is hydrated and the reader's own after that.",
  },
  timeZone: {
    type: "string",
    description: "Whose today is marked, such as Europe/Paris. Without it, the reader's.",
  },
  now: {
    type: "Date | number | string",
    description:
      "The moment on the server, so that its HTML knows the present too. The reader's own clock counts after that.",
  },
  labels: {
    type: "Partial<MonthPickerLabels>",
    description:
      "Your own words: choose, change, chooseEnd, current, clear, chooseYear, previousYear, nextYear, previousYears, nextYears, quarter, quarterName, fiscalYear, range, rangeStart, rangeEnd, selected and unavailable.",
  },
};

const gridRows: PropDocs<MonthGridOwnProps> = {
  year: {
    type: "string",
    description: 'The year that is shown, such as "2026". Use with onYearChange.',
  },
  defaultYear: {
    type: "string",
    description: "The year at the start. Without it, that of the value, else this one.",
  },
  onYearChange: {
    type: "(year: string) => void",
    description: "Called when another year is to be shown.",
  },
  renderItem: {
    type: "(value: string, state: MonthGridItemState) => ReactNode",
    description:
      "What stands under the name in a tile, such as a sum. There is room for one short line.",
  },
  getItemDescription: {
    type: "(value: string) => string | undefined",
    description:
      "Read out behind the name of a tile: what renderItem shows, or why it can't be chosen.",
  },
  onDraftChange: {
    type: "(draft: DateRange | null) => void",
    description:
      "Tells each step of a range: with the first end alone, and with null when it is given up.",
  },
};

const fieldRows: PropDocs<Pick<MonthPickerFieldProps, "clearable" | "onInvalid" | "labels">> = {
  clearable: {
    type: "boolean",
    default: "false",
    description: "Shows a button that empties the field, while there is something in it.",
  },
  onInvalid: {
    type: '(reason: "incomplete" | "too-early" | "too-late" | "unavailable") => void',
    description:
      "Called when the focus leaves the field, or Enter is pressed, and what stands there can't be used.",
  },
  labels: {
    type: "Partial<DateFieldLabels>",
    description:
      "Your own words for what is wrong, such as unavailable for a month that is ruled out.",
  },
};

const triggerRows: PropDocs<Pick<MonthPickerTriggerProps, "placeholder" | "clearable" | "icon">> = {
  placeholder: {
    type: "ReactNode",
    default: '"Choose a month"',
    description: "Shown while nothing is chosen.",
  },
  clearable: {
    type: "boolean",
    default: "false",
    description: "Shows a button that empties it, while there is a value.",
  },
  icon: { type: "ReactNode", description: "In place of the calendar. null draws none." },
};

const contentRows: PropDocs<
  Pick<MonthPickerContentProps, "side" | "align" | "collisionPadding" | "container">
> = {
  side: sideRow("the grid", "the field"),
  align: alignRow("the grid", "the field", '"start"'),
  collisionPadding: collisionPaddingRow("the grid"),
  container: containerRow("the grid"),
};

export default {
  kind: "component",
  id: "month-picker",
  title: "Month Picker",
  description: "A month, a quarter or a year, or a span of them, from one small grid.",
  category: "dates",
  keywords: [
    "month input",
    "quarter picker",
    "year picker",
    "fiscal year",
    "billing period",
    "month range",
    "year of birth",
    "calendar",
  ],
  imports: ["Field", "FieldLabel", "MonthPicker", "MonthPickerContent", "MonthPickerField"],
  usage:
    'export function BillingMonth() {\n  return (\n    <Field>\n      <FieldLabel>Billing month</FieldLabel>\n      <MonthPicker name="month" min="2024-03">\n        <MonthPickerField />\n        <MonthPickerContent />\n      </MonthPicker>\n    </Field>\n  );\n}',
  examples: [
    "month-picker-basic",
    "month-picker-quarters",
    "month-picker-range",
    "month-picker-year",
    "month-picker-in-the-page",
  ],
  exampleTitles: {
    "month-picker-quarters": "Quarters of a tax year",
    "month-picker-range": "From one month to another",
    "month-picker-year": "Year of birth",
    "month-picker-in-the-page": "In the page, with numbers",
  },
  notes: [
    {
      id: "field-or-button",
      title: "Field or button",
      text: "`MonthPickerField` can be typed in, and suits a month people know by heart, such as the end of a card. `MonthPickerTrigger` is a button that shows the value. Quarters, years and ranges can't be typed, so they need the button.",
    },
    {
      id: "values",
      title: "What the value is",
      text: 'A text that sorts by itself and has no time zone: `"2026-12"`, `"2026-Q4"` or `"2026"`. `periodRange` gives the days it covers.',
      code: 'periodRange("2026-12"); // { start: "2026-12-01", end: "2026-12-31" }',
    },
    {
      id: "fiscal-years",
      title: "Years that don't begin in January",
      text: "With `fiscalYearStart={4}` the first quarter is April to June, and each tile names its months, so that nobody has to count. The value is named after the calendar year in which the fiscal one begins. Some countries name it after the year it ends in: then set your own words with `labels.fiscalYear`. Pass the same `fiscalYearStart` to `periodRange`.",
    },
    {
      id: "ranges",
      title: "Ranges",
      text: "The first press sets one end, the second the other, in either order. Pressing the same tile twice chooses it alone. Until then `onValueChange` is silent, and Escape gives up the first press. In a form, `names` gives each end a name of its own.",
    },
    {
      id: "in-the-page",
      title: "Without a popup",
      text: "`MonthGrid` also stands by itself, as a filter beside a report. It then takes the props of MonthPicker, and pressing the chosen tile again empties it, unless it is `required`.",
    },
  ],
  props: [
    { component: "MonthPicker", rows: pickerRows },
    {
      component: "MonthPickerField",
      rows: fieldRows,
      inherits: {
        text: "What MonthPicker doesn't have, such as prefix and variant, is that of",
        label: "Date Field",
        href: "/docs/components/date-field/",
      },
    },
    { component: "MonthPickerTrigger", rows: triggerRows },
    { component: "MonthPickerContent", rows: contentRows },
    {
      component: "MonthGrid",
      rows: gridRows,
      inherits: {
        text: "Outside a MonthPicker it takes that one's props too, without open. Every other prop is that of",
        label: "a div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
  ],
  variants: {
    axes: {
      anatomy: ["grid", "field", "button"],
      selection: ["single", "range"],
      unit: ["month", "quarter", "year"],
      size: ["sm", "md", "lg"],
      state: ["default", "filled", "disabled", "read-only"],
    },
    except: [
      {
        when: { anatomy: ["field"], unit: ["quarter", "year"] },
        why: "Only months can be typed.",
      },
      { when: { anatomy: ["field"], selection: ["range"] }, why: "A range can't be typed." },
      {
        when: { selection: ["range"], state: ["default"] },
        why: "With nothing chosen a range looks like a single choice.",
      },
      {
        when: { anatomy: ["grid"], state: ["read-only"] },
        why: "A grid to read looks like one to choose from.",
      },
    ],
  },
  keyboard: [
    { keys: "Alt + Arrow Down", action: "In the field, opens the grid." },
    { keys: "Enter or Space", action: "Opens the grid, and in it chooses the tile." },
    {
      keys: "Arrow keys",
      action: "Go to the tile beside, above or below, and on into the next year.",
    },
    { keys: "Home or End", action: "The first or the last tile of the year." },
    { keys: "Page Up or Page Down", action: "The same tile a year earlier or later." },
    {
      keys: "Escape",
      action: "Gives up a range that is half chosen, or the list of years. Else closes the grid.",
    },
  ],
  accessibility:
    "The field or the button takes the name, the hint and the error of its Field; without one, give it an `aria-label`. The tiles are a grid with one tab stop, and each is read as it is shown and in full: Q4, Fourth quarter 2026, October to December. Tiles that can't be chosen are still reached by the arrow keys, so that people learn why: say it with `getItemDescription`. The year is announced when it changes, and so is the first end of a range.",
  motion:
    "The popup fades and scales in over 150 ms, and the tiles change colour in the same time. With reduced motion both happen at once.",
  size: {
    limit: 6600,
    why: "It is a grid with ranges, fiscal years, limits and its own keyboard, and the field, the button and the popup around it.",
  },
  variables: [
    {
      name: "--glowyx-month-picker-width",
      default: "16rem",
      description: "How wide the months of a year are.",
      part: "month-grid",
    },
    {
      name: "--glowyx-month-picker-month-height",
      default: "2.5rem",
      description: "The least height of a month.",
      part: "month-grid-item",
    },
    {
      name: "--glowyx-month-picker-month-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of a month, and of both ends of a range.",
      part: "month-grid-item",
    },
    {
      name: "--glowyx-month-picker-fill",
      type: "color",
      default: "var(--primary)",
      description:
        "The month that is chosen, and the tint of a range. The word stays `--primary-foreground`.",
      part: ["month-grid-item", "month-grid-cell"],
    },
  ],
} as const satisfies Item;
