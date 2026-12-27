import type { MarkOwnProps, SearchHighlightOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const markProps: PropDocs<MarkOwnProps> = {
  tone: {
    type: '"sun" | "brand" | "success" | "error"',
    default: '"sun"',
    description: "The colour of the marks. sun is a pale yellow.",
  },
  variant: {
    type: '"fill" | "underline" | "bold"',
    default: '"fill"',
    description:
      "fill lies behind the letters and moves none of them. underline and bold can also be told without colour.",
  },
};

const rows: PropDocs<SearchHighlightOwnProps> = {
  children: {
    type: "string",
    description: "The text. It is shown as it is written: tags in it are letters like all others.",
  },
  query: {
    type: "string | readonly string[]",
    description:
      "What somebody searched for. Each word of a string counts for itself, each string of a list is one phrase. Empty, the text has no marks.",
  },
  ranges: {
    type: "readonly { start: number; end: number }[]",
    description:
      "The places to mark, when a server has found them. They count as text.slice does. query is then left aside.",
  },
  excerpt: {
    type: "number",
    description:
      "Shows about so many characters around the first mark, cut between words, with dots where text is left out. Without a mark it is the start of the text.",
  },
  wholeWords: {
    type: "boolean",
    default: "false",
    description: '"art" marks only the word, not the letters in "party".',
  },
  matchCase: {
    type: "boolean",
    default: "false",
    description: 'Otherwise "paris" marks "Paris".',
  },
  matchAccents: {
    type: "boolean",
    default: "false",
    description: 'Otherwise "cafe" marks "café", and "café" marks "cafe".',
  },
  locale: {
    type: "string",
    description:
      'The language of the text, where its capitals have rules of their own: "tr" for Turkish.',
  },
  ...markProps,
};

export default {
  kind: "component",
  id: "search-highlight",
  title: "Search Highlight",
  description: "Marks the words somebody searched for inside a result's text.",
  category: "typography",
  keywords: ["highlight", "mark", "search results", "matching text", "excerpt", "snippet"],
  imports: ["SearchHighlight"],
  usage:
    "export function Result({ title, query }: { title: string; query: string }) {\n  return <SearchHighlight query={query}>{title}</SearchHighlight>;\n}",
  examples: [
    "search-highlight-results",
    "search-highlight-excerpt",
    "search-highlight-from-a-server",
    "search-highlight-tones",
  ],
  exampleTitles: {
    "search-highlight-results": "A list that is searched while one types",
    "search-highlight-excerpt": "The place around the first mark",
    "search-highlight-from-a-server": "Places that a server has found",
    "search-highlight-tones": "Mark by itself",
  },
  notes: [
    {
      id: "it-only-marks",
      title: "It marks, and doesn't search",
      text: "Which results to show is up to you or your server. For the same rules, in any case and with accents or without, call `findText(text, query)`: it returns the places, and an empty list when there is none.",
      code: 'import { findText } from "glowyx-ui";\n\nconst found = recipes.filter(({ name }) => findText(name, query).length > 0);',
    },
    {
      id: "long-lists",
      title: "Long lists, while one types",
      text: "Put the query through `useDeferredValue` once, above the list. The field then follows every key, and the marks come when there is time. In each row it would do the same work 200 times.",
      code: 'const [query, setQuery] = useState("");\nconst shown = useDeferredValue(query);\n\nreturn rows.map((row) => (\n  <SearchHighlight key={row.id} query={shown}>\n    {row.title}\n  </SearchHighlight>\n));',
    },
    {
      id: "server-places",
      title: "Places from a server",
      text: "`ranges` counts as JavaScript does, in UTF-16 units. A server in Go, Rust or PHP often counts bytes, which are more as soon as a text has an accent or an emoji: turn them into places in the string first. Places that overlap, or lie outside the text, are put right.",
    },
    {
      id: "html",
      title: "Text only",
      text: "It takes a string and never reads it as HTML, so what somebody typed can't run in your page. If your server sends text with `<em>` around the matches, ask it for the places instead.",
    },
  ],
  props: [
    { component: "SearchHighlight", rows, inherits: renderNote("span") },
    {
      component: "Mark",
      rows: markProps,
      inherits: {
        ...renderNote("span"),
        text: "Also takes any attribute of a mark element. More on render in",
      },
    },
  ],
  variants: {
    axes: {
      tone: ["sun", "brand", "success", "error"],
      variant: ["fill", "underline", "bold"],
    },
  },
  accessibility:
    "Each match is a native mark element, and a mark inside a word doesn't split the word for a screen reader. Most screen readers don't mention marks, so say how many results there are beside the field, in an element with the role status, as the first example does. On every tone the text keeps a contrast of 4.5:1, also where the text around it is muted. Forced colours use the system's own colours for marked text.",
  motion: "None. Marks come and go with every key, so they don't fade.",
  variables: [
    {
      name: "--glowyx-search-highlight-fill",
      type: "color",
      default: "var(--glow-3, oklch(0.87 0.16 95))",
      description: "The colour of a mark, unless `tone` names another. It is mixed with the page.",
      part: "mark",
    },
    {
      name: "--glowyx-search-highlight-radius",
      type: "radius",
      default: "2px",
      description: "The corner of a mark that is filled.",
      part: "mark",
    },
    {
      name: "--glowyx-search-highlight-line",
      default: "2px",
      description: "How thick the line of an `underline` is.",
      part: "mark",
    },
  ],
} as const satisfies Item;
