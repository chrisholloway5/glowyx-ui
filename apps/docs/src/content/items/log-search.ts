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
      text: "Give it `search` and `counts` of your server, and `fields` with the values that are common. Without them it searches sample entries of `log-search-sample.ts`.",
      code: "<LogSearch\n  search={({ query, window, cursor, signal }) => api.logs({ query, window, cursor, signal })}\n  counts={({ query, window, signal }) => api.histogram({ query, window, signal })}\n  fields={facets}\n  subscribe={(onEntry) => stream.listen(onEntry)}\n/>",
    },
    {
      text: "A search line is words, quoted texts, `field:value` and a minus for without. `parseLogQuery` of `log-search-query.ts` reads it on your server too. A word with a minus keeps it.",
    },
    {
      text: "Entries are `LogEntry`, with `values` for what else each one says. Every value gets Only this and Without this.",
    },
    {
      text: 'What is searched and the time stand in the address as `log-q`, `log-last`, `log-from` and `log-to`. Copy link writes the moments that were searched, not "the last hour".',
    },
    {
      text: "Entries of `subscribe` are filtered by the words and values of the line, which may differ from how your server searches. Only the newest 200 are kept in the page.",
    },
  ],
  accessibility:
    "The search is a landmark, the entries a table called Log entries, and each message a button that opens all values. The bars are one stop of Tab: arrows move, a press narrows to that stretch, and a table says the same. New entries are counted aloud at most every ten seconds, and wait above while you read. J and K move between entries once you switch them on. The time window comes after the page, so that it loads lighter.",
} as const satisfies Item;
