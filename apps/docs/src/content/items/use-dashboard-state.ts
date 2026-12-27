import type { UseDashboardStateOptions, UseDashboardStateResult } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseDashboardStateOptions> = {
  schema: {
    type: "{ [field]: { kind, values?, label?, names? } }",
    description:
      'What people can filter by. kind is "options", "number", "date" or "text"; names are what describe() says for a value.',
  },
  defaults: {
    type: "Partial<DashboardState>",
    default: '{ period: { preset: "last-30-days" } }',
    description:
      "What the page begins with. It never stands in the address. A default that people take away stays away.",
  },
  presets: {
    type: "DatePresetOption[]",
    description: "Periods of your own beside dateRangePresets, such as a financial half year.",
  },
  store: {
    type: '"address" | "memory"',
    default: '"address"',
    description: "memory keeps the state in the page and leaves the address alone.",
  },
  initial: {
    type: "DashboardSearch",
    description:
      "The query as the server has it, for the first render: its text, a URLSearchParams, or the searchParams of a Next.js page. Without it the first render shows the defaults.",
  },
  navigate: {
    type: '(search: string, history: "replace" | "push") => void',
    description:
      "Writes the address in place of window.history, for a router that keeps a state of its own. It runs in a transition, and pending is true while it is at work.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      'For the numbers and dates of describe(). Default: the reader\'s, and "en-US" on a server.',
  },
  labels: {
    type: "Partial<DashboardStateLabels>",
    description: 'Your own words for describe(): names of periods, comparisons, "not".',
  },
};

export default {
  kind: "hook",
  id: "use-dashboard-state",
  title: "useDashboardState",
  description: "A page's period, filters and chosen marks, kept in the address for shared links.",
  category: "hooks",
  keywords: [
    "dashboard filters",
    "cross filter",
    "URL state",
    "date range",
    "deep link",
    "saved views",
  ],
  imports: ["useDashboardState"],
  usage:
    'const schema = {\n  country: { kind: "options", values: ["de", "it"] },\n} as const;\n\nexport function Sales() {\n  const state = useDashboardState({ schema });\n\n  return (\n    <button type="button" onClick={() => state.toggleFilter("country", "de")}>\n      {state.describe()}\n    </button>\n  );\n}',
  clientUsage: true,
  examples: ["use-dashboard-state-cross-filter", "use-dashboard-state-server"],
  exampleTitles: {
    "use-dashboard-state-cross-filter": "Press to filter the rest",
    "use-dashboard-state-server": "A link, on a server and in the page",
  },
  notes: [
    {
      id: "data",
      title: "Your data",
      text: "It loads nothing. Ask your server with query, or with period and filters: resolvePeriod makes dates of the period, and testQuery tests records against the filters. A card that can't follow a filter should say so.",
    },
    {
      id: "server",
      title: "On a server",
      text: "parseDashboardState reads the same link without React, and dashboardStateToQuery writes one. Give the hook the same query as initial, and the first render has the figures and the filters that belong together. Put the path before a query, because an empty href keeps the old one.",
      code: 'const options = { schema };\nconst { period, filters } = parseDashboardState(await searchParams, options);\nconst link = "/sales" + dashboardStateToQuery({ period }, options);',
    },
    {
      id: "history",
      title: "Back",
      text: 'A choice adds a step to the browser\'s history. What is typed into a "text" or "number" filter replaces the entry. Each setter but toggleFilter, setSelection, apply and clear takes { history } to say otherwise.',
    },
    {
      id: "old-links",
      title: "Old links",
      text: "A period, a value or a filter that nobody knows any more is left out, counts as its default and is named in dropped. The address keeps it until the next change. Parameters that are no field of the schema stay as they are.",
    },
    {
      id: "waiting",
      title: "While it loads",
      text: "The values follow a press at once. pending is true while a router that navigate calls, or with memory React, is still at work. An app that loads with Suspense from the address alone can pass query through useDeferredValue.",
    },
    {
      id: "marks",
      title: "Chosen marks",
      text: "selection holds what people marked, such as a row or a bar, by a name of yours. It stands in the address, and describe() leaves it out.",
    },
    {
      id: "private",
      title: "Not for private data",
      text: "An address ends up in the browser's history, in the logs of servers and in messages. Names of patients, tokens and the like don't belong in it.",
    },
  ],
  signature: "useDashboardState(options: UseDashboardStateOptions): UseDashboardStateResult",
  parameters: {
    "options.schema": options.schema,
    "options.defaults": options.defaults,
    "options.presets": options.presets,
    "options.store": options.store,
    "options.initial": options.initial,
    "options.navigate": options.navigate,
    "options.locale": options.locale,
    "options.labels": options.labels,
  },
  returns: {
    type: "UseDashboardStateResult",
    description: "The state, functions that change it, and what to say about it.",
    rows: {
      period: {
        type: "DashboardPeriod",
        description: "The value of a PeriodPicker: a preset's name or dates, and the comparison.",
      },
      filters: {
        type: "QueryCondition[]",
        description: "At most one for each field, in the order of the schema.",
      },
      selection: { type: "Record<string, string>", description: "The chosen marks." },
      setPeriod: { type: "(period, options?) => void", description: "Takes the picker's value." },
      setFilter: {
        type: "(field, filter | null, options?) => void",
        description:
          "Sets one field, or takes its filter away. An unfinished filter counts as none.",
      },
      toggleFilter: {
        type: "(field, value) => void",
        description: 'Adds a value to "is", or takes it out. Twice is back where it was.',
      },
      setSelection: { type: "(name, value | null) => void", description: "Marks, or unmarks." },
      set: {
        type: "(change, options?) => void",
        description: "Several things in one step of the history, as a sheet with Apply does.",
      },
      apply: { type: "(search) => void", description: "Takes over a saved view." },
      queryFor: { type: "(change) => string", description: "The query a change would give." },
      normalize: {
        type: "(search) => string",
        description: "Another query in its shortest form, to compare with query.",
      },
      clear: { type: "() => void", description: "Back to the defaults." },
      dropped: { type: "string[]", description: 'What a link said that is unknown: "Team: east".' },
      isDefault: { type: "boolean", description: "Nothing differs from the defaults." },
      describe: {
        type: "() => string",
        description: "The sentence for a status line: period, comparison and filters.",
      },
      query: { type: "string", description: 'The dashboard\'s part of the query, or "".' },
      pending: { type: "boolean", description: "A router or React is still at work." },
    },
  },
  accessibility:
    "It moves no focus and says nothing by itself. Put describe() into a live region, so that a new filter is heard once.",
} as const satisfies Item;
