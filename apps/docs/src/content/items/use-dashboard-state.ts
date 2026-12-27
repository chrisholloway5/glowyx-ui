import type { UseDashboardStateOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseDashboardStateOptions> = {
  fields: {
    type: "QueryField[]",
    description:
      "What people can filter by: the same list that FilterBar and testQuery take. The options of a choice are the only values that a link can choose; without options any is taken.",
  },
  defaults: {
    type: "DashboardChange",
    default: '{ period: { preset: "last-30-days" } }',
    description:
      "What the page begins with: period, filters and selection, or some of them. It never stands in the address. A default that people take away stays away.",
  },
  prefix: {
    type: "string",
    default: '""',
    description:
      'Stands before every name in the address, so that two dashboards, or one and a table, keep apart: "sales-".',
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
    description:
      'Your own words for describe(): names of periods and comparisons, "not", and values for an option whose label alone says too little.',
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
    'const fields = [\n  {\n    id: "country",\n    label: "Country",\n    kind: "choice",\n    options: [\n      { value: "de", label: "Germany" },\n      { value: "it", label: "Italy" },\n    ],\n  },\n] as const;\n\nexport function Sales() {\n  const state = useDashboardState({ fields });\n\n  return (\n    <button type="button" onClick={() => state.toggleFilter("country", "de")}>\n      {state.describe()}\n    </button>\n  );\n}',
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
      text: "It loads nothing. Ask your server with query, or with period and filters: resolvePeriod makes dates of the period, and testQuery tests records against the filters. A chart shouldn't be filtered by its own pick, or its other bars are gone and nothing is left to press: leave the filter of its field out, as the first example does. A card that can't follow a filter should say so.",
      code: 'const others = state.filters.filter((filter) => filter.field !== "country");\nconst bars = orders.filter((order) => testQuery(others, order, fields));',
    },
    {
      id: "server",
      title: "On a server",
      text: "parseDashboardState reads the same link without React, and dashboardStateToQuery writes one; its search is the query as it is now, whose other parameters stay. Give the hook the same query as initial, and the first render has the figures and the filters that belong together. Put the path before a query, because an empty href keeps the old one.",
      code: 'const options = { fields };\nconst search = await searchParams;\nconst { filters } = parseDashboardState(search, options);\nconst week = { period: { preset: "last-7-days" }, filters };\nconst link = "/sales" + dashboardStateToQuery(week, { ...options, search });',
    },
    {
      id: "strangers",
      title: "A link is anybody's to write",
      text: "It can choose periods, filters and marks, and nothing else. But it can ask for a thousand years by the hour, so let your server limit how long a period may be, and hold its bucket against bucketsFor. What dropped and a text filter hold comes from the link: show it as what the link says, not as words of your own.",
    },
    {
      id: "tomorrow",
      title: "Tomorrow, and elsewhere",
      text: 'A preset stays a name in the address: "Last 7 days" are other days tomorrow, and whoever opens the link sees them by the time zone and the first day of the week that you give resolvePeriod. For a link that always shows the same days, write the days.',
      code: 'const days = resolvePeriod(state.period, today);\nconst link = days && state.queryFor({\n  period: { ...days.current, compare: days.previous ?? "none" },\n});',
    },
    {
      id: "minutes",
      title: "The last minutes",
      text: "A period is made of days. For a page that watches the last minutes, keep the value of LiveTimeWindow in useAddressState beside it: both write the same address, and a link holds both. describeDashboardState({ filters }, { fields }) then says the filters without a period.",
    },
    {
      id: "history",
      title: "Back",
      text: 'A choice adds a step to the browser\'s history. What is typed into a "text" or "number" filter replaces the entry. Every setter but clear takes { history } to say otherwise.',
    },
    {
      id: "routers",
      title: "With a router",
      text: "Next.js follows without more. Where a server component reads the query, let its router write the address, so that it asks the server. Routers that keep a state of their own always need navigate.",
      code: '// Next.js, when the server reads the query\nnavigate: (search, history) => router[history](pathname + search, { scroll: false })\n\n// React Router\nnavigate: (search, history) =>\n  navigate({ search, hash }, { replace: history === "replace", preventScrollReset: true })\n\n// TanStack Router\nnavigate: (search, history) =>\n  router.history[history](location.pathname + search + location.hash)',
    },
    {
      id: "old-links",
      title: "Old links",
      text: "A period or a value that nobody knows any more is left out, counts as its default and is named in dropped; the rest of the link holds. The address keeps it until the next change. A field that is gone can't be told from a parameter of somebody else, so it stays in the address and does nothing. Leave the options of a field out until they are loaded, or a link's values count as unknown. A link says only what differs from your defaults: with other defaults it means something else, and so does a view that you have saved.",
    },
    {
      id: "waiting",
      title: "While it loads",
      text: "The values follow a press at once. pending is true while a router that navigate calls is still at work. An app that loads with Suspense from the values alone can pass query through useDeferredValue.",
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
    "options.fields": options.fields,
    "options.defaults": options.defaults,
    "options.prefix": options.prefix,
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
        description: "At most one for each field, in the order of the fields.",
      },
      selection: { type: "Record<string, string>", description: "The chosen marks." },
      setPeriod: { type: "(period, options?) => void", description: "Takes the picker's value." },
      setFilter: {
        type: "(field, filter | null, options?) => void",
        description:
          "Sets one field, or takes its filter away. An unfinished filter counts as none.",
      },
      toggleFilter: {
        type: "(field, value, options?) => void",
        description:
          'Adds a value to "is", or to "include" of a field with multiple, or takes it out. Twice is back where it was.',
      },
      setSelection: {
        type: "(name, value | null, options?) => void",
        description: "Marks, or unmarks.",
      },
      set: {
        type: "(change, options?) => void",
        description:
          "Several things in one step of the history, as a sheet with Apply does. Of two filters for a field the last one counts.",
      },
      apply: {
        type: "(search, options?) => void",
        description: "Takes over a saved view, as if its link had been opened.",
      },
      queryFor: { type: "(change) => string", description: "The query a change would give." },
      normalize: {
        type: "(search) => string",
        description: "Another query in its shortest form, to compare with query.",
      },
      clear: { type: "() => void", description: "Back to the defaults." },
      dropped: {
        type: "{ name, label, text }[]",
        description:
          'What a link said that is unknown: { name: "team", label: "Team", text: "east" }. For period, compare, bucket and mark the label is the name. A text is cut after 60 signs.',
      },
      isDefault: { type: "boolean", description: "Nothing differs from the defaults." },
      describe: {
        type: "() => string",
        description: "The sentence for a status line: period, comparison and filters.",
      },
      query: { type: "string", description: 'The dashboard\'s part of the query, or "".' },
      pending: { type: "boolean", description: "The router that navigate calls is at work." },
    },
  },
  accessibility:
    "It moves no focus and says nothing by itself. Put describe() into a live region, so that a new filter is heard once.",
} as const satisfies Item;
