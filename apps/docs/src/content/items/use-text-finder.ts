import type { UseTextFinderOptions, UseTextFinderReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseTextFinderOptions> = {
  matchCase: {
    type: "boolean",
    default: "false",
    description: 'With `true`, "paris" doesn\'t find "Paris".',
  },
  matchAccents: {
    type: "boolean",
    default: "false",
    description: 'With `true`, "cafe" doesn\'t find "café".',
  },
  wholeWords: {
    type: "boolean",
    default: "false",
    description: 'Finds "art" only as a word of its own, not in "party".',
  },
  locale: {
    type: "string",
    description: 'The language of the text, such as `"tr"`, where İ is the capital of i.',
  },
  limit: {
    type: "number",
    default: "1000",
    description:
      "Stops after so many places, so that one letter searched in a whole book doesn't hold up the page. `count` is then this number: write 1000+.",
  },
  scroll: {
    type: "boolean",
    default: "true",
    description:
      "Whether the present place is brought into view: when the query changes, and by `next` and `previous`.",
  },
};

const returned: PropDocs<UseTextFinderReturn> = {
  count: {
    type: "number",
    description: "How many places were found, `limit` at most. It follows the content.",
  },
  index: {
    type: "number",
    description: "Which of them is the present one, from 0. -1 while there is none.",
  },
  next: {
    type: "() => void",
    description:
      "Goes to the next place, and from the last one to the first. The same function in every render.",
  },
  previous: {
    type: "() => void",
    description:
      "Goes to the place before, and from the first one to the last. The same function in every render.",
  },
  supported: {
    type: "boolean",
    description:
      "Whether the browser can mark the places. The rest works without. `false` on a server.",
  },
};

export default {
  kind: "hook",
  id: "use-text-finder",
  title: "useTextFinder",
  description: "Finds words in a part of the page and marks them, as Ctrl+F does.",
  category: "hooks",
  keywords: [
    "find in page",
    "search in text",
    "highlight matches",
    "css custom highlight api",
    "ctrl+f",
    "next match",
  ],
  imports: ["useTextFinder"],
  usageImports: [{ from: "react", names: ["useRef", "useState"] }],
  usage: `export function Terms() {
  const text = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const { count, index, next, previous } = useTextFinder(text, query);

  return (
    <>
      <input
        type="search"
        aria-label="Find in the terms"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.shiftKey ? previous() : next();
        }}
      />
      <output>{count === 0 ? "" : \`\${index + 1} of \${count}\`}</output>
      <div ref={text}>
        <p>Loans last six weeks and can be renewed twice.</p>
      </div>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-text-finder-basic", "use-text-finder-live"],
  exampleTitles: {
    "use-text-finder-basic": "Find in a page of terms",
    "use-text-finder-live": "A log that grows",
  },
  notes: [
    {
      id: "marks",
      title: "The marks",
      text: "The browser paints them over the text (the CSS Custom Highlight API), so no element is added and React never meets one it didn't write. Chrome, Edge and Safari can, and Firefox since version 140. Elsewhere `supported` is `false`: say how many places there are, and `next` still scrolls to each. In a few lines of your own text, `SearchHighlight` writes real `<mark>` elements instead.",
    },
    {
      id: "colours",
      title: "Their colours",
      text: "The colours are the system's own for marks and for a selection. Set these on the element to have others. Its size and its weight can't change: such a mark takes no part in the layout.",
      lang: "css",
      code: `.terms {
  --glowyx-text-finder-fill: #fde68a;
  --glowyx-text-finder-text: #1c1917;
  --glowyx-text-finder-now-fill: #ea580c;
  --glowyx-text-finder-now-text: #fff;
}`,
    },
    {
      id: "where",
      title: "What is found",
      text: "The query is one phrase. A word is found over an `<em>` in the middle of it, but not from the end of one paragraph into the next. Left out is what nobody sees: hidden elements, a closed `<details>`, what stands in a field, and the words in a `<canvas>` or a `<video>` for browsers that can't draw it. Keep the field and the count outside of the element, or the count would find itself.",
    },
    {
      id: "changing",
      title: "Content that changes",
      text: "New text is searched a tenth of a second later, also what a class, `hidden` or `open` shows or hides, and all of it when the element itself is shown at last, as in the panel of a tab. The present place stays the same one, also when others come before it, and nothing scrolls by itself. In a very long text hand over `useDeferredValue(query)`, so that typing stays smooth. A list that draws only its rows in view has only those to search.",
    },
    {
      id: "scrolling",
      title: "Scrolling",
      text: "It jumps, as the browser's own search does, and moves nothing while the place is in view. For a bar that covers the top give the box that scrolls a `scroll-padding-top`. A query that is there from the start scrolls nothing: call `next` or `previous` if it should.",
    },
  ],
  signature:
    "useTextFinder(ref: RefObject<HTMLElement | null>, query: string, options?: UseTextFinderOptions): UseTextFinderReturn",
  parameters: {
    ref: {
      type: "RefObject<HTMLElement | null>",
      required: true,
      description: "The element whose text is searched.",
    },
    query: {
      type: "string",
      required: true,
      description: "What to look for, as one phrase. An empty one, or blanks alone, finds nothing.",
    },
    "options.matchCase": options.matchCase,
    "options.matchAccents": options.matchAccents,
    "options.wholeWords": options.wholeWords,
    "options.locale": options.locale,
    "options.limit": options.limit,
    "options.scroll": options.scroll,
  },
  returns: {
    type: "UseTextFinderReturn",
    description: "How many places there are, which is the present one, and the way to the others.",
    rows: returned,
  },
  accessibility:
    "Screen readers don't tell of the marks. Say “3 of 12” in an `output` beside the field, as the examples do, and leave the focus in the field while people press Enter to go on. A reader who wants to hear the place itself needs the text around it: write it into the `output` too where that matters.",
  size: {
    limit: 2600,
    why: "It reads the text node by node as people see it, turns places into ranges over several elements, scrolls nested boxes to them and follows the content.",
  },
} as const satisfies Item;
