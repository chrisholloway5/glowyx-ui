import type { OrderLookup, UseDocumentOrderOptions, UseDocumentOrderReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseDocumentOrderOptions> = {
  kind: {
    type: "string",
    description:
      'What is counted: each kind has numbers of its own. Any word, such as "note" or "figure".',
  },
  id: {
    type: "string",
    default: "an id from React's useId",
    description: "What others find it by. Two with one id count as one.",
  },
  data: {
    type: "Data",
    description: "What others get to know of it, such as a title for a list of figures.",
  },
};

const rows: PropDocs<UseDocumentOrderReturn> = {
  ref: {
    type: "RefCallback<Element>",
    description:
      "Goes on the element whose place in the page counts. Without it nothing is counted.",
  },
  index: { type: "number", description: "Its place among those of its kind, from 0." },
  id: { type: "string", description: "The id you gave, or one from useId." },
};

const lookup: PropDocs<OrderLookup> = {
  get: {
    type: "(id: string) => { id, index, data } | undefined",
    description:
      "useOrderLookup(kind).get: the item with this id, or undefined while there is none.",
  },
  items: {
    type: "readonly { id, index, data }[]",
    description: "useOrderLookup(kind).items: all of the kind, in the order of the page.",
  },
};

export default {
  kind: "hook",
  id: "use-document-order",
  title: "useDocumentOrder",
  description: "Numbers things that stand anywhere in a page by their order in it.",
  category: "hooks",
  keywords: [
    "footnote numbers",
    "figure numbers",
    "cross references",
    "numbering",
    "order in the DOM",
    "list of figures",
    "counter",
  ],
  imports: ["DocumentOrder", "useDocumentOrder"],
  usage:
    'export function Figure({ id, title }: { id: string; title: string }) {\n  const { ref, index } = useDocumentOrder({ kind: "figure", id, data: { title } });\n\n  return (\n    <figure ref={ref} id={id}>\n      <figcaption>\n        Figure {index + 1}. {title}\n      </figcaption>\n    </figure>\n  );\n}\n\nexport function Article() {\n  return (\n    <DocumentOrder>\n      <Figure id="depth" title="Depth at low tide" />\n      <Figure id="ships" title="Ships that called" />\n    </DocumentOrder>\n  );\n}',
  clientUsage: true,
  examples: ["use-document-order-figures", "use-document-order-notes"],
  exampleTitles: {
    "use-document-order-figures": "Figures, and a sentence that points at one",
    "use-document-order-notes": "Notes under a text",
  },
  notes: [
    {
      id: "scope",
      title: "Put DocumentOrder around the text",
      text: "It draws nothing and holds the count. Another one inside starts again at 0, as for each article on a page of many. With `kinds` the inner one counts only what it names, and leaves the rest to the one outside.",
      code: '<DocumentOrder>\n  <Figure id="map" title="The harbour" />\n  <DocumentOrder kinds={["note"]}>{chapter}</DocumentOrder>\n</DocumentOrder>',
    },
    {
      id: "lookup",
      title: "Point at something, or list them all",
      text: "`useOrderLookup(kind)` gives `get(id)` and `items`. On a server, what stands further down the page isn't known yet, and `get` returns `undefined`: write words that are right without the number until then.",
      code: 'const figure = useOrderLookup("figure").get("depth");\n\nreturn <a href="#depth">{figure ? `figure ${figure.index + 1}` : "the figure"}</a>;',
    },
    {
      id: "place",
      title: "The place is that of the element",
      text: "What counts is where the element with `ref` stands in the page. For something that opens in a portal, such as a note in a popover, put `ref` on its trigger, which stays in the text.",
    },
    {
      id: "suspense",
      title: "With Suspense in the middle",
      text: "React wakes up a part in `Suspense` after the rest of the page. If numbered things stand in it and after it, a first number may differ from the server's for a moment. Put `suppressHydrationWarning` on the element that holds the number: the server's stays in sight until all are counted. A DocumentOrder that is wholly inside or outside of the part needs nothing.",
    },
  ],
  signature:
    "useDocumentOrder<Data>(options: UseDocumentOrderOptions<Data>): UseDocumentOrderReturn",
  parameters: {
    "options.kind": options.kind,
    "options.id": options.id,
    "options.data": options.data,
  },
  returns: {
    type: "UseDocumentOrderReturn",
    description:
      "The ref for the element, and its place. useOrderLookup(kind) returns get and items.",
    rows: { ...rows, ...lookup },
  },
  accessibility:
    "The numbers are text that you write into the page, so they are read out, found and copied like any other. Give a link that is only a number a name that says what it is, such as `Note 3`.",
  motion:
    "However many things come or go at once, they are counted one time, before the page is painted, and only those whose number has changed are drawn again.",
  size: {
    limit: 2000,
    why: "It counts by the order in the page and by the order of rendering for a server, hears of what is moved, and brings the lookup and the part around the text with it.",
  },
} as const satisfies Item;
