import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "search-results-page",
  category: "website-templates",
  family: "small-pages",
  title: "Site Search Results",
  description: "Results of a website's search with the words marked, kinds to filter and a way on.",
  keywords: [
    "site search",
    "search page",
    "search engine results",
    "serp",
    "no results",
    "did you mean",
    "faceted search",
  ],
  makeItYours: [
    {
      text: "Set `startWith` in `search-results-page-data.tsx` to an empty text: it holds the sample's word. From then on the page looks for what its address says, `/search?q=bins`, so a form in your header with a field named `q` leads there.",
      code: '<form action="/search">\n  <input name="q" type="search" aria-label="Search" />\n</form>',
    },
    {
      text: 'Your own search is one function, handed over in a file with "use client". It gives as many results as `perPage` says, and how many there are of each kind for these words, also while one kind is chosen. An error that it throws is shown with a button to try again.',
      code: 'const search: Search = async (query, { kind, page, signal }) => {\n  const asked = new URLSearchParams({ q: query, kind: kind ?? "", page: String(page) });\n  const response = await fetch("/api/search?" + asked, { signal });\n  if (!response.ok) throw new Error(response.statusText);\n  return response.json();\n};\n\n<SearchResultsPage search={search} />',
    },
    {
      text: "A site of some hundred pages needs no server for it: write the list in `search-results-page-index.ts` while you build the site. It comes along with this page only, and takes words in quotes as they stand.",
    },
    {
      text: "Hand over the query of the address as `address`, and the answer to it as `first`. Then the results are in the server's HTML, and the page works without scripts too: the field is a form, and the pages are links.",
      code: "const address = await searchParams;\n\n<SiteSearch address={address} first={await find(address)} />",
    },
    {
      text: "Send titles and texts without any HTML. The words are marked here, by cutting the text up. If your search found other forms of a word, name them in `words`, and those are marked.",
    },
    {
      text: "`best` is an answer that you have written yourself, for what is asked most. It stands above the first page of results.",
    },
    {
      text: "When nothing is found, `near` has other words that do find something. `popular` and `ask` are the two other ways on: pages that many people look for, and a person. Leave one out with an empty list, or `null`.",
    },
    {
      text: "The kinds are those of `labels.kinds`, in that order. Add yours to the type `Kind` and to the icons. With only one there is no choice to make, and the row goes.",
    },
  ],
  keyboard: [
    { keys: "Enter", action: "In the field, looks for the words without waiting." },
    { keys: "Escape", action: "In the field, clears the words." },
    { keys: "Arrow keys", action: "In the row of kinds, choose the next or the one before." },
  ],
  accessibility:
    "The field stands in a search landmark and has a label that everybody sees. It keeps the focus while people type, and the number of results is said once they stop. The results are an ordered list below a heading with their number. After another page of results the focus is on that heading, as the link that was pressed belongs to the page before. A found word is a `mark` with a ground on which it can be read in both modes.",
  motion:
    "None but the sign that turns in the field while a search takes its time, and the shapes that stand in for the very first results. With reduced motion the shapes don't pulse.",
} as const satisfies Item;
