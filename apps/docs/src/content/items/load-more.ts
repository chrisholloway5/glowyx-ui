import type { LoadMoreOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<LoadMoreOwnProps> = {
  onLoadMore: {
    type: "(options: { signal: AbortSignal }) => Promise<unknown>",
    description:
      "Required. Fetches the next entries and puts them in your list. The promise settles when that is done, and a rejection shows the error. signal is aborted when resetKey changes or the component goes away.",
  },
  hasMore: {
    type: "boolean",
    description: "Required. Whether there are more entries.",
  },
  auto: {
    type: "boolean | number",
    default: "false",
    description:
      "Loads by itself as people come near the end: always, or so many times. After that the button waits for a press.",
  },
  ahead: {
    type: "number",
    default: "400",
    description: "How far before the end auto begins, in px.",
  },
  loaded: {
    type: "number",
    description:
      "How many entries are there. With 0, and no more to come, nothing is drawn: an empty list has words of its own.",
  },
  total: {
    type: "number",
    description: "How many there are in all.",
  },
  variant: {
    type: '"button" | "text" | "progress"',
    default: '"button"',
    description:
      'An outlined button, a quiet one that looks like a link, or the button below a line with "40 of 312". progress needs loaded, and total for the line.',
  },
  at: {
    type: '"end" | "start"',
    default: '"end"',
    description:
      "Which end of the list it stands at. With start, what one reads stays in place as older entries come in above.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "For a request that something else has under way, such as the first page.",
  },
  error: {
    type: "unknown",
    description:
      "An error that is kept elsewhere, as by a data library whose promise doesn't reject. Anything truthy shows the error.",
  },
  resetKey: {
    type: "string | number",
    description:
      "A new value, such as the filter, starts over: the request under way is aborted and forgotten.",
  },
  href: {
    type: "string",
    description:
      "The next page's address. Until the page's script runs, the button is a link to it, for people and for search engines.",
  },
  list: {
    type: "RefObject<HTMLElement | null>",
    description:
      "The element around the entries, when that isn't the list beside this component. It shows whether anything new came, and where the focus goes.",
  },
  target: {
    type: "RefObject<HTMLElement | null>",
    description: "The element that scrolls. By default the nearest one around it, or the page.",
  },
  labels: {
    type: "Partial<LoadMoreLabels>",
    description:
      "The words it writes itself, for another language: load, loading, retry, error, end, count and added. error may be a function of the error, and end is null for no words.",
  },
};

export default {
  kind: "component",
  id: "load-more",
  title: "Load More",
  description: "Brings the next entries of a long list, by a button or as people reach the end.",
  category: "navigation",
  keywords: [
    "infinite scroll",
    "show more",
    "endless",
    "feed",
    "lazy",
    "next page",
    "older messages",
  ],
  imports: ["LoadMore"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage:
    "export function Orders({ first, total }: { first: string[]; total: number }) {\n  const [orders, setOrders] = useState(first);\n  return (\n    <>\n      <ul>\n        {orders.map((order) => (\n          <li key={order}>{order}</li>\n        ))}\n      </ul>\n      <LoadMore\n        hasMore={orders.length < total}\n        onLoadMore={async ({ signal }) => {\n          const answer = await fetch('/api/orders?from=' + orders.length, { signal });\n          if (!answer.ok) throw new Error(answer.statusText);\n          const next: string[] = await answer.json();\n          setOrders((orders) => [...orders, ...next]);\n        }}\n      />\n    </>\n  );\n}",
  clientUsage: true,
  examples: ["load-more-basic", "load-more-auto", "load-more-older", "load-more-error"],
  exampleTitles: {
    "load-more-auto": "By itself, then by a button",
    "load-more-older": "Older messages above",
    "load-more-error": "A try that failed",
  },
  notes: [
    {
      id: "auto",
      title: "Loading by itself",
      text: "`auto` asks again after each answer whether the end is still near, so a tall window fills up. It never sends two requests at once. It stops after an error, and after two answers that brought nothing new, and leaves the rest to the button. If your page has a footer, give `auto` a number such as `2`: with `true` people chase a footer that runs away from them.",
    },
    {
      id: "filters",
      title: "When the list changes",
      text: "Give `resetKey` the filter or the search text. A request for the list before is then aborted. Pass `signal` to `fetch`, or look at `signal.aborted` before you put anything in the list, so that a late answer stays out.",
      code: "<LoadMore\n  resetKey={filter}\n  hasMore={hasMore}\n  onLoadMore={async ({ signal }) => {\n    const next = await fetchPage(filter, { signal });\n    if (!signal.aborted) add(next);\n  }}\n/>",
    },
    {
      id: "react-query",
      title: "With React Query",
      text: "Its `fetchNextPage` keeps an error to itself. Hand on what the query knows.",
      code: "<LoadMore\n  hasMore={query.hasNextPage}\n  loading={query.isFetching}\n  error={query.isFetchNextPageError}\n  onLoadMore={() => query.fetchNextPage()}\n/>",
    },
    {
      id: "virtual-lists",
      title: "Lists that draw only a part",
      text: "It counts the elements of the list to see whether anything came. Where only the visible rows are in the page, tell it with `loaded`.",
    },
  ],
  props: [{ component: "LoadMore", rows: props, inherits: renderNote("div") }],
  variants: {
    axes: {
      variant: ["button", "text", "progress"],
      state: ["default", "loading", "error", "end"],
    },
    except: [
      {
        when: { variant: ["text"], state: ["end"] },
        why: "Without a button it looks like the first.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Enter or Space",
      action: "Loads more. The focus then goes to the first new entry.",
    },
  ],
  accessibility:
    'Always a real button, also with `auto`, so nobody depends on scrolling. While it loads it keeps the focus, says "Loading" and takes no press. After a key the focus moves to the first new entry, after a click it stays. With the last page the button goes, and the focus moves on to the first new entry instead of getting lost. Screen readers hear "20 more loaded, 60 of 312" when `loaded` and `total` are given, and an error at once.',
  size: {
    limit: 3100,
    why: "It loads by a press or by itself, says what has come, and leads the focus on when the button goes.",
  },
  motion:
    "The spinner turns, and the line of progress grows over 300 ms. With reduced motion both stand still.",
} as const satisfies Item;
