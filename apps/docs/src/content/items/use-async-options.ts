import type { AsyncOptions, UseAsyncOptionsOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseAsyncOptionsOptions<unknown>> = {
  load: {
    type: "({ query, cursor, signal }) => Promise<{ items: Item[]; cursor?: string | null }>",
    description:
      "Asks your server for the items that fit the query. A cursor in the answer says that there is another page: the next request brings it along. Reject when it fails.",
  },
  delay: {
    type: "number",
    default: "250",
    description: "How long the typing has to pause before a request goes out, in milliseconds.",
  },
  minLength: {
    type: "number",
    default: "0",
    description:
      "How many characters it takes for a request. With 0, the empty query loads when the list opens.",
  },
  keepPrevious: {
    type: "boolean",
    default: "true",
    description: "Leaves the old items in place while new ones load, so the list doesn't flash.",
  },
  cache: {
    type: "boolean",
    default: "true",
    description: "Keeps the answers, by query, until the component is gone.",
  },
  initialItems: {
    type: "readonly Item[]",
    description: "What the empty query shows, such as recent choices. It is then never loaded.",
  },
  labels: {
    type: "Partial<AsyncOptionsLabels>",
    description:
      'The words of statusText: loading, error, and results, a function of the count and hasMore. Default: "Loading", "Could not load, try again" and "12 results".',
  },
};

const rows: PropDocs<AsyncOptions<unknown>> = {
  items: { type: "readonly Item[]", description: "The items to show, of all pages so far." },
  status: {
    type: '"idle" | "waiting" | "loading" | "loading-more" | "ready" | "error"',
    description:
      "idle says that nothing was asked for with this text, such as that of a choice. waiting is the pause after a key, before the request.",
  },
  error: { type: "unknown", description: 'What load threw, while status is "error".' },
  hasMore: { type: "boolean", description: "Whether there is another page." },
  loadMore: {
    type: "() => void",
    description:
      "Loads the next page. Does nothing while something loads, after an error and at the end, so a list may call it whenever its end is in view.",
  },
  retry: { type: "() => void", description: "Sends again what failed." },
  query: { type: "string", description: "The text as it was typed." },
  setQuery: {
    type: "(query: string, details?: { reason: string }) => void",
    description:
      "Takes the text. Goes straight on onInputValueChange of a Combobox: the name of a choice is then kept, but not searched for.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Loads the current query when the list opens, if it isn't there yet.",
  },
  statusText: {
    type: "string",
    description:
      "A line for a polite live region. Empty for the first 300 ms of a wait, so quick answers stay quiet.",
  },
};

export default {
  kind: "hook",
  id: "use-async-options",
  title: "useAsyncOptions",
  description: "Loads options while a person types: waits, cancels, caches and pages.",
  category: "hooks",
  keywords: [
    "async combobox",
    "remote search",
    "typeahead",
    "debounce",
    "race condition",
    "infinite scroll",
    "autocomplete",
  ],
  imports: [
    "Combobox",
    "ComboboxContent",
    "ComboboxEmpty",
    "ComboboxInput",
    "ComboboxItem",
    "ComboboxList",
    "useAsyncOptions",
  ],
  usage:
    'export function TownField() {\n  const towns = useAsyncOptions<string>({\n    load: async ({ query, signal }) => {\n      const answer = await fetch("/api/towns?q=" + encodeURIComponent(query), { signal });\n      if (!answer.ok) throw new Error("The towns could not be loaded");\n      return { items: await answer.json() };\n    },\n  });\n\n  return (\n    <Combobox\n      items={towns.items}\n      filter={null}\n      onInputValueChange={towns.setQuery}\n      onOpenChange={towns.onOpenChange}\n    >\n      <ComboboxInput aria-label="Town" />\n      <ComboboxContent>\n        <ComboboxEmpty>{towns.statusText || "Loading"}</ComboboxEmpty>\n        <ComboboxList>\n          {(town: string) => (\n            <ComboboxItem key={town} value={town}>\n              {town}\n            </ComboboxItem>\n          )}\n        </ComboboxList>\n      </ComboboxContent>\n    </Combobox>\n  );\n}',
  clientUsage: true,
  examples: ["use-async-options-basic", "use-async-options-pages", "use-async-options-race"],
  exampleTitles: {
    "use-async-options-pages": "More pages, and an error",
    "use-async-options-race": "A slow answer that must not win",
  },
  notes: [
    {
      id: "filter",
      title: "Your server filters",
      text: "The items come as they fit the query, so tell the list to show them all: `filter={null}` on Combobox and Autocomplete. Otherwise it filters once more by its own rule, and a match for another spelling disappears.",
    },
    {
      id: "when",
      title: "What is asked for, and when",
      text: "Nothing loads before the list opens or somebody types. A new query aborts the request before it: hand `signal` to `fetch`, so that the browser drops it too. Without that the old answer still never counts. Spaces around the text make no new query.",
    },
    {
      id: "errors",
      title: "When it fails",
      text: "`load` has to reject: `fetch` doesn't by itself when the server answers with an error. The old items go then, because they belong to another query. When a further page fails, the pages before it stay. `retry` sends the same request again.",
    },
    {
      id: "depends",
      title: "Options that depend on another field",
      text: "`load` is always the newest one, but the kept answers don't know what else it reads. When a town depends on the country, give the component that calls the hook the country as its `key`: that also empties the field, whose town is no longer right.",
      code: "<TownField key={country} country={country} />",
    },
  ],
  signature: "useAsyncOptions<Item>(options: UseAsyncOptionsOptions<Item>): AsyncOptions<Item>",
  parameters: {
    "options.load": options.load,
    "options.delay": options.delay,
    "options.minLength": options.minLength,
    "options.keepPrevious": options.keepPrevious,
    "options.cache": options.cache,
    "options.initialItems": options.initialItems,
    "options.labels": options.labels,
  },
  returns: {
    type: "AsyncOptions<Item>",
    description: "The items with their state, and what goes on the list's props.",
    rows,
  },
  accessibility:
    'Put `statusText` in a live region that is there from the start: ComboboxEmpty, AutocompleteStatus or an element with `role="status"`. It says that something loads, how many results there are, and that it failed. Offer `retry` as a button beside the message.',
} as const satisfies Item;
