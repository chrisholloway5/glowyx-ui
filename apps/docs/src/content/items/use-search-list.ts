import type { UseSearchListOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseSearchListOptions<unknown>> = {
  text: {
    type: "(item: T) => string | readonly string[]",
    required: true,
    description:
      "The text of an item to look in, or several, the one that is shown first. Asked once for each item while `items` is the same list, so it goes by the item alone.",
  },
  limit: {
    type: "number",
    default: "50",
    description: "The most hits.",
  },
  search: {
    type: "string",
    description: "What is looked for, when you hold it.",
  },
  onSearchChange: {
    type: "(search: string) => void",
    description: "Called with what is looked for when `setSearch` changes it.",
  },
};

export default {
  kind: "hook",
  id: "use-search-list",
  title: "useSearchList",
  description: "Finds items in a list while somebody types, also with a slip of the pen.",
  category: "hooks",
  keywords: [
    "search as you type",
    "filter a list",
    "fuzzy search",
    "typo",
    "autocomplete",
    "find in list",
  ],
  imports: ["Input", "useSearchList"],
  usage: `export function TownPicker({ towns }: { towns: readonly string[] }) {
  const { hits, search, setSearch } = useSearchList(towns, { text: (town) => town });

  return (
    <>
      <Input
        type="search"
        aria-label="Find a town"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <ul>
        {hits.map(({ item, index }) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
      <p role="status">{hits.length} found</p>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-search-list-basic", "use-search-list-marks"],
  exampleTitles: {
    "use-search-list-basic": "Find a town",
    "use-search-list-marks": "Mark the letters that fit",
  },
  notes: [
    {
      id: "fits",
      title: "What fits",
      text: "Capitals, accents and the order of the words don't count. A word of four letters or more may have one slip: a letter too many, too few, another one, or two in the wrong order. Such hits come last and have no `marks`. A number has to be right: 1043 is no slip of 1042.",
    },
    {
      id: "marks",
      title: "Show what fits",
      text: "`marks` are places in the first text of an item: give both to `MatchText`. An item that was found by another of its texts has none.",
    },
    {
      id: "size",
      title: "How long a list",
      text: "Good for some thousand items that are in the browser already. For more, ask your server: `useAsyncOptions` does that while somebody types. Keep `items` the same array between renders, for each new one is read anew.",
    },
    {
      id: "pick",
      title: "To pick one, use Combobox or Command",
      text: "They have the arrow keys and what a screen reader needs. This hook is for a list that stays on the page: contacts, settings, files.",
    },
  ],
  signature:
    "useSearchList<T>(items: readonly T[], options: UseSearchListOptions<T>): { hits: readonly SearchHit<T>[]; search: string; setSearch: (next: string) => void }",
  parameters: {
    items: { type: "readonly T[]", description: "The list to look in." },
    "options.text": options.text,
    "options.limit": options.limit,
    "options.search": options.search,
    "options.onSearchChange": options.onSearchChange,
  },
  returns: {
    type: "{ hits, search, setSearch }",
    description: "What fits, and what is looked for.",
    rows: {
      hits: {
        type: "readonly SearchHit<T>[]",
        description:
          "What fits, the best first and slips last: `item`, its `index` in the list and `marks`. All items in their order while nothing is looked for, up to `limit`.",
      },
      search: {
        type: "string",
        description:
          "What is looked for, for the `value` of a field. The hits may follow a moment later.",
      },
      setSearch: {
        type: "(next: string) => void",
        description: "Looks for something else. Stays the same function.",
      },
    },
  },
  accessibility:
    'Say how many there are in a `role="status"` region that is always on the page, also when there are none. Give the field a label and `type="search"`.',
} as const satisfies Item;
