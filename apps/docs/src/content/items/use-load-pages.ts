import type { UseLoadPagesOptions, UseLoadPagesReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseLoadPagesOptions<unknown>> = {
  getId: {
    type: "(item: Item) => string",
    description: "What tells two entries apart, so that none stands twice.",
  },
  initial: {
    type: "{ items: Item[]; cursor?: string | null }",
    description: "A first page that is there already, such as from a server.",
  },
};

const rows: PropDocs<UseLoadPagesReturn<unknown>> = {
  items: {
    type: "Item[]",
    description: "The entries of all pages so far.",
  },
  status: {
    type: '"idle" | "loading" | "success" | "error"',
    description: "loading is the first page, also after reload. error keeps the entries there are.",
  },
  loadingMore: {
    type: "boolean",
    description: "Whether a further page is on its way.",
  },
  hasMore: {
    type: "boolean",
    description: "Whether there is a further page. Also true when the first one failed.",
  },
  error: {
    type: "unknown",
    description: 'What load threw, while status is "error".',
  },
  loadMore: {
    type: "() => Promise<void>",
    description:
      "Loads the next page. Pressed twice it asks once. After a failed page it tries that again.",
  },
  retry: {
    type: "() => void",
    description: "Sends again what failed.",
  },
  reload: {
    type: "() => Promise<void>",
    description:
      "Loads from the start, and keeps the old entries until the first new page is there.",
  },
  prepend: {
    type: "(items: Item[]) => void",
    description: "Puts entries on top. One that is in the list moves there.",
  },
  update: {
    type: "(id, patch | (item) => Item) => void",
    description: "Changes one entry.",
  },
  remove: {
    type: "(id: string) => void",
    description: "Takes one entry out. A page on its way doesn't bring it back.",
  },
};

export default {
  kind: "hook",
  id: "use-load-pages",
  title: "useLoadPages",
  description: "Loads a long list page by page, without doubles, with an end and another try.",
  category: "hooks",
  keywords: ["pagination", "infinite scroll", "cursor", "load more", "feed", "server pages"],
  imports: ["LoadMore", "useLoadPages"],
  usage:
    'export function Orders() {\n  const { items, status, error, hasMore, loadMore } = useLoadPages(\n    "orders",\n    async ({ cursor, signal }) => {\n      const answer = await fetch("/api/orders?after=" + (cursor ?? ""), { signal });\n      if (!answer.ok) throw new Error("The orders could not be loaded");\n      return (await answer.json()) as { items: { id: string }[]; cursor?: string };\n    },\n    { getId: (order) => order.id },\n  );\n\n  return (\n    <>\n      <ul>\n        {items.map((order) => (\n          <li key={order.id}>{order.id}</li>\n        ))}\n      </ul>\n      <LoadMore hasMore={hasMore} loading={status === "loading"} error={error} onLoadMore={loadMore} />\n    </>\n  );\n}',
  clientUsage: true,
  examples: ["use-load-pages-basic", "use-load-pages-newest"],
  exampleTitles: { "use-load-pages-newest": "New entries on top" },
  notes: [
    {
      id: "scroll",
      title: "Who asks for the next page",
      text: "The hook doesn't watch the scrolling. Hand loadMore to Load More, with auto if the list should grow as people come near its end, or to a button.",
    },
    {
      id: "empty",
      title: "Empty pages",
      text: "A page with nothing new but a cursor is passed over, at most five times in a row. Then it stops until loadMore is called again.",
    },
    {
      id: "key",
      title: "The key",
      text: "Only a new key begins the list anew: put the filter and the order into it. initial counts for the first visit of the first key.",
    },
  ],
  signature:
    "useLoadPages<Item>(key: string | null, load: (request: LoadPagesRequest) => Promise<LoadedPage<Item>>, options: UseLoadPagesOptions<Item>): UseLoadPagesReturn<Item>",
  parameters: {
    key: { type: "string | null", description: "What is loaded. null loads nothing." },
    load: {
      type: "({ cursor, signal }) => Promise<{ items: Item[]; cursor?: string | null }>",
      description: "Asks for one page. A cursor in the answer says that there is another.",
    },
    "options.getId": options.getId,
    "options.initial": options.initial,
  },
  returns: {
    type: "UseLoadPagesReturn<Item>",
    description: "The list, how it stands, and what changes it.",
    rows,
  },
  accessibility:
    "The hook draws nothing. Load More says how many came and keeps the focus sensible; with a list of your own, move the focus to the first new entry only after a press. Where an entry can be removed by a button in it, hand the focus on yourself.",
} as const satisfies Item;
