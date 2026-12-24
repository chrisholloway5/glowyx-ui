import type { UseAddressStateOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseAddressStateOptions> = {
  history: {
    type: '"replace" | "push"',
    default: '"replace"',
    description:
      "replace changes the entry in the browser's history, push adds one, to which Back returns. setState takes it too, for a single change.",
  },
  initial: {
    type: "AddressSearch",
    description:
      "The query as the server has it, for the first render: its text, a URLSearchParams, or the searchParams of a Next.js page. Without it the first render shows the defaults.",
  },
  prefix: {
    type: "string",
    default: '""',
    description:
      "Stands before every name in the address, so that two tables on a page keep apart.",
  },
  resets: {
    type: "{ [name]: string[] }",
    description:
      'What goes back to its default when something else changes: { page: ["q", "status"] } starts at page 1 with each new filter.',
  },
  navigate: {
    type: '(search: string, history: "replace" | "push") => void',
    description:
      "Writes the address in place of window.history, for a router that keeps a state of its own. It gets the new query without the hash.",
  },
};

export default {
  kind: "hook",
  id: "use-address-state",
  title: "useAddressState",
  description: "Keeps filters, sorting, tab and page in the address, so Back and links work.",
  category: "hooks",
  keywords: ["URL state", "query string", "search params", "filters", "deep link", "back button"],
  imports: ["addressField", "Input", "useAddressState"],
  usage:
    'const fields = {\n  q: addressField.text(),\n  page: addressField.integer(1),\n};\n\nexport function Search() {\n  const [{ q }, setState] = useAddressState(fields, { resets: { page: ["q"] } });\n\n  return (\n    <Input\n      aria-label="Search"\n      value={q}\n      onChange={(event) => setState({ q: event.target.value })}\n    />\n  );\n}',
  clientUsage: true,
  examples: ["use-address-state-basic", "use-address-state-tabs"],
  exampleTitles: {
    "use-address-state-basic": "A filtered list",
    "use-address-state-tabs": "A step for Back",
  },
  notes: [
    {
      id: "fields",
      title: "The fields",
      text: "`addressField` has `text`, `integer`, `choice`, `list`, `day`, `flag` and `custom`. Each takes its default, which never stands in the address. What is broken in an old or edited link, such as `page=-3`, counts as the default and is removed with the next change. `integer` takes `min` (1, or the default where that is lower) and `max`.",
      code: 'const fields = {\n  status: addressField.list([], { values: ["open", "late"] }),\n  sort: addressField.choice(["due", "-due"], "due"),\n  from: addressField.day(),\n  archived: addressField.flag(),\n  area: addressField.custom<Area | null>(null, { parse: readArea, format: writeArea }),\n};',
    },
    {
      id: "writing",
      title: "When it is written",
      text: "A change shows at once, in every component that uses the same fields. It is written 300 ms after the last one, because browsers refuse many writes in a row, or before that when somebody follows a link or leaves the page. With `push` it is written at once. Other parameters and the hash stay as they are.",
    },
    {
      id: "server",
      title: "On a server",
      text: "`readAddress` reads the same fields from a request, for your query to the database. Give the hook the same query as `initial`, and the first render has the rows and the filters that belong together. `writeAddress` makes the query for a link; put the path before it, because an empty `href` keeps the old query.",
      code: 'const search = await searchParams;\nconst { q, page } = readAddress(fields, search);\nconst next = "/orders" + writeAddress(fields, { page: page + 1 }, search);',
    },
    {
      id: "routers",
      title: "With a router",
      text: "The Next.js app router follows without more. If a server component reads the query, let the router write it, so that it asks the server. React Router keeps a state of its own and always needs `navigate`.",
      code: '// Next.js, when the server reads the query\nnavigate: (search, history) => router[history](pathname + search, { scroll: false })\n\n// React Router\nnavigate: (search, history) =>\n  navigate({ search, hash }, { replace: history === "replace", preventScrollReset: true })',
    },
    {
      id: "private",
      title: "Not for private data",
      text: "An address ends up in the browser's history, in the logs of servers and in messages. Names of patients, tokens and the like don't belong in it.",
    },
    {
      id: "older-browsers",
      title: "Older browsers",
      text: "A link that changes only the query is noticed through the browser's Navigation API. A browser without it shows the change when the component renders next. Back and Forward work everywhere.",
    },
  ],
  signature:
    "useAddressState<Fields extends AddressFields>(fields: Fields, options?: UseAddressStateOptions<Fields>): [state: AddressState<Fields>, setState: SetAddressState<Fields>]",
  parameters: {
    fields: {
      type: "Record<string, AddressField>",
      description: "What stands in the address: a name for each, and its kind from addressField.",
    },
    "options.history": options.history,
    "options.resets": options.resets,
    "options.prefix": options.prefix,
    "options.initial": options.initial,
    "options.navigate": options.navigate,
  },
  returns: {
    type: "[state, setState]",
    description: "The values, and a function that changes some of them.",
    rows: {
      state: {
        type: "AddressState<Fields>",
        description:
          "A value for each field. A list or an object stays the same one until it changes.",
      },
      setState: {
        type: "(change, options?: { history }) => void",
        description:
          "Takes the fields to change, or a function that gets the last state and returns them. It is always the same function.",
      },
    },
  },
  accessibility:
    "Changing the address moves no focus and scrolls nothing. Say what came of a new filter in a live region, such as the number of rows.",
  size: {
    limit: 2700,
    why: "It holds seven kinds of fields, the reading and writing that a server needs too, and what is on its way into the address.",
  },
} as const satisfies Item;
