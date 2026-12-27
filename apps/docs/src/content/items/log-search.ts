import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "log-search",
  title: "Log Search",
  description: "Searches millions of entries by time and words, with bars over time and live view.",
  category: "app-templates",
  family: "dashboards-technical",
  keywords: ["log explorer", "live tail", "log viewer", "search logs", "observability", "errors"],
  makeItYours: [
    {
      text: "Give it `search` and `counts` of your server, and `fields` with the values that are common. Without `search` it searches sample entries of `log-search-sample.ts`, and without `counts` your search has no bars.",
      code: "<LogSearch\n  search={({ query, window, cursor, signal }) => api.logs({ query, window, cursor, signal })}\n  counts={({ query, window, signal }) => api.histogram({ query, window, signal })}\n  fields={facets}\n  subscribe={(onEntry) => stream.listen(onEntry)}\n/>",
    },
    {
      text: "A search line is words, quoted texts, `field:value` and a minus for without. `parseLogQuery` of `log-search-query.ts` reads it on your server too, as `words`, `without` and `fields`.",
    },
    {
      text: "`search` answers with `entries`, `more`, and the `cursor` for the next part. Give `total` if you know it. Without it the page says that there are more, and not how many. A search without an answer ends after 30 seconds.",
    },
    {
      text: "Entries are `LogEntry`, with `values` for what else each one says. Every value gets Only this and Without this.",
    },
    {
      text: 'What is searched and the time stand in the address as `log-q`, `log-last`, `log-from` and `log-to`. Copy link writes the moments that were searched, not "the last hour". Change the names with `prefix`. For a router of your own, pass `navigate`, and your page\'s `searchParams` as `address`.',
    },
    {
      text: "With `subscribe` there is a Live button. It searches once more, so that nothing is missing in between, and counts the bars again every 30 seconds. Live entries are filtered by `fitsLogQuery`, which may differ from how your server searches. After 200 of them the page shows only the newest, and says so.",
    },
  ],
  accessibility:
    "The search is a landmark, the entries a table called Log entries, and each message a button that opens all values. The bars are one stop of Tab: arrows move, a press narrows to that stretch, and a table says the same. New entries are counted aloud at most every ten seconds, and wait above while you read. J and K move between entries once you switch them on. When a new search takes away what has the focus, the focus goes to the line that says what was found.",
} as const satisfies Item;
