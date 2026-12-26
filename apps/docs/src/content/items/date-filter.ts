import type { DateFilterContentOwnProps, DateFilterOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { alignRow, containerRow, sideRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const shared = {
  value: {
    type: "DateFilterValue | null",
    description:
      'The condition, when you keep it yourself: { operator: "before", date: "2026-12-24" }. null is none.',
  },
  defaultValue: {
    type: "DateFilterValue | null",
    default: "null",
    description: "The condition at the start, when you don't.",
  },
  operators: {
    type: "readonly DateFilterOperator[]",
    default: "all nine",
    description:
      'The conditions to choose from, in their order: "is", "before", "after", "between", "last", "next", "older", "empty" and "not-empty".',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of dates and numbers. Default: that of DateSettingsProvider, else the visitor's.",
  },
  timeZone: {
    type: "string",
    description:
      "Where it is today, for “in the last 7 days”. Default: that of DateSettingsProvider, else the visitor's.",
  },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server, for what depends on today in its HTML. Default: that of DateSettingsProvider.",
  },
  labels: {
    type: "Partial<DateFilterLabels>",
    description:
      "Your own words: operators for the list, a sentence for each operator, any, clearFilter, condition, date, amount, unit, startDate, endDate, clear, apply, and what is matched: only, upTo, from, within, withoutDate, withDate and incomplete.",
  },
} as const;

const filterRows: PropDocs<DateFilterOwnProps> = {
  label: { type: "string", description: "Required. The name of the column: “Created”." },
  ...shared,
  onValueChange: {
    type: "(value: DateFilterValue | null) => void",
    description: "Runs with a condition that was applied, or with null when it was cleared.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The height of the button and of the controls: 32 or 40px.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes the filter out of use. What is set stays.",
  },
  open: { type: "boolean", description: "Whether the form is open, when you control it." },
  defaultOpen: { type: "boolean", default: "false", description: "Whether it starts open." },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Runs when it opens or closes.",
  },
  side: sideRow("the form", "the button"),
  align: alignRow("the form", "the button", '"start"'),
  container: containerRow("the form"),
};

const contentRows: PropDocs<DateFilterContentOwnProps> = {
  label: {
    type: "string",
    description: "Names the group of controls. Leave it out in a popover that has the name.",
  },
  ...shared,
  onValueChange: {
    type: "(value: DateFilterValue | null) => void",
    description:
      "Runs with each Apply, also with the condition that is there already, so that you can close your popover. null is cleared.",
  },
  live: {
    type: "boolean",
    default: "false",
    description:
      "Tells each change at once and has no Apply button, for a panel that stays open. While the condition isn't whole it tells null.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The height of the controls: 32 or 40px.",
  },
  container: containerRow("each list"),
};

export default {
  kind: "component",
  id: "date-filter",
  title: "Date Filter",
  description: "A table's date condition: is, before, after, between, in the last or empty.",
  category: "dates",
  keywords: [
    "table filter",
    "date condition",
    "before and after",
    "older than",
    "last 7 days",
    "column filter",
    "saved view",
    "filter chip",
  ],
  imports: ["DateFilter"],
  usage:
    'export function CreatedFilter() {\n  return <DateFilter label="Created" onValueChange={(created) => loadOrders({ created })} />;\n}',
  usageImports: [{ from: "./api", names: ["loadOrders"] }],
  clientUsage: true,
  // The usage asks for a file of the reader's own.
  panel: { example: "date-filter-saved" },
  examples: ["date-filter-table", "date-filter-inline", "date-filter-saved"],
  exampleTitles: {
    "date-filter-table": "Over a table of orders",
    "date-filter-inline": "In a side panel",
    "date-filter-saved": "Saved views",
  },
  notes: [
    {
      id: "rows",
      title: "Filtering the rows",
      text: "The button filters nothing by itself. `matchesDateFilter` answers for one cell: a day, a moment, or nothing. A moment counts on its day in `timeZone`, so 23:30 in New York isn't filtered as tomorrow. No condition matches every row.",
      code: "const shown = orders.filter((order) =>\n  matchesDateFilter(created, order.createdAt, { today, timeZone }),\n);",
    },
    {
      id: "query",
      title: "Filtering on a server",
      text: '`dateFilterRange` gives the moments for a query. `before` no longer belongs to it, and `null` is an open side. The range is `null` for "empty" and "not-empty", which ask whether there is a date at all.',
      code: "const range = dateFilterRange(created, { today, timeZone });\n\n// where created_at >= range.from and created_at < range.before",
    },
    {
      id: "meaning",
      title: "What a condition matches",
      text: "Before and after leave the day itself out, and between has both its ends. The last 7 days are today and the six days before. A row without a date is matched only by “is empty”. The line below the controls says it with dates, such as “Up to 23 December 2026”.",
    },
    {
      id: "saved",
      title: "Addresses and saved views",
      text: "The value is plain JSON with only what its operator needs. “In the last 7 days” is saved as that and not as dates, so it is right next week too. An operator this version doesn't know is shown as its own text and left as it is. It matches every row.",
    },
    {
      id: "own-popover",
      title: "In a popover of your own",
      text: "`DateFilterContent` is the form alone. Put it in a popover with other filters and close that in `onValueChange`, or give it `live` in a panel that stays open.",
    },
    {
      id: "translate",
      title: "In other languages",
      text: "Dates, numbers and the names of units come from the browser. The sentences are English: pass yours in `labels`. Those with a period also get its number and unit, for languages that bend the words.",
      code: 'const labels = {\n  any: "alle",\n  before: (date: string) => "vor dem " + date,\n  last: (_: string, amount: number) => "in den letzten " + amount + " Tagen",\n  operators: { before: "vor dem", last: "in den letzten" },\n};\n\n<DateFilter label="Erstellt" locale="de-DE" operators={["before", "last"]} labels={labels} />;',
    },
  ],
  props: [
    {
      component: "DateFilter",
      rows: filterRows,
      inherits: {
        text: "className goes to the element around the button. ref and every other prop go to the button. It takes the props of",
        label: "a button",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button",
      },
    },
    {
      component: "DateFilterContent",
      rows: contentRows,
      inherits: {
        text: "Every other prop goes to the element around the controls. It takes the props of",
        label: "a div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
  ],
  variants: {
    axes: {
      state: ["empty", "set", "open", "disabled"],
      size: ["sm", "md"],
      operator: ["is", "before", "between", "last", "empty"],
    },
    except: [
      {
        when: { state: ["empty"], operator: ["before", "between", "last", "empty"] },
        why: "Without a condition there is no operator to show.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter or Space", action: "On the button, opens the form." },
    { keys: "Tab", action: "Goes from the condition to what it needs, then to Clear and Apply." },
    { keys: "Enter", action: "In a date or a number, applies the condition." },
    { keys: "Escape", action: "Closes the form and changes nothing." },
  ],
  accessibility:
    "The button's name is the whole sentence: “Created is before 24 Dec 2026”, or “Created: any”. The button that clears it stands beside it as one of its own, named “Clear Created”, and leaves the focus on the filter. The form is a dialog with the column's name. Choosing another condition doesn't move the focus. What is matched is a status, so a screen reader hears it after each change. Apply with something missing leads there.",
  motion:
    "The form fades and scales in over 150 ms, and the colours fade over 150 ms. With reduced motion both change at once.",
  size: {
    limit: 3700,
    why: "Two components: a button that says its condition and can be cleared, and a form of nine conditions with the sentence of what each matches.",
  },
  variables: [
    {
      name: "--glowyx-date-filter-width",
      default: "20rem",
      description: "How wide the popup is.",
      part: "popover-content",
    },
  ],
} as const satisfies Item;
