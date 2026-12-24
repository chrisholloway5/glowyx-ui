import type { VirtualRow, VirtualRows, VirtualRowsOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<VirtualRowsOptions> = {
  count: { type: "number", description: "How many rows the list has." },
  getKey: {
    type: "(index: number) => string | number",
    description:
      "A key for the row at an index. The same row has to keep its key when it moves: heights are remembered by it, and the list finds its place again by it. An index won't do for a list that changes at its start.",
  },
  estimate: {
    type: "number | ((index: number) => number)",
    description:
      "The height of a row that hasn't been drawn yet, in px, or a function that says it for each row. The nearer the truth, the steadier the scrollbar. Give another number when all rows change, as with a compact view: the heights are then measured afresh.",
  },
  scroller: {
    type: 'RefObject<HTMLElement | null> | "page"',
    description: 'The element that scrolls, or "page" when the page itself does.',
  },
  overscan: {
    type: "number",
    default: "6",
    description: "Rows drawn above and below those on screen.",
  },
  initialCount: {
    type: "number",
    default: "20",
    description:
      "Rows drawn on a server, and until the browser has measured the scroller. A test in jsdom, where nothing has a size, sees these.",
  },
  keep: {
    type: "readonly number[]",
    description:
      "Rows that stay in the page even off screen, by index, such as the one with the focus. An index that doesn't exist is left out.",
  },
  anchor: {
    type: '"start" | "end"',
    default: '"start"',
    description:
      '"end" starts at the last row, and follows new rows for as long as the list is scrolled to its end.',
  },
};

const row: PropDocs<VirtualRow> = {
  index: { type: "number", description: "The row's place in your data." },
  key: { type: "string | number", description: "What getKey gave for it." },
  start: {
    type: "number",
    description:
      "Where the row begins, in px from the top of the list. An estimate until the rows above it are measured.",
  },
  gap: {
    type: "number",
    description:
      "Space to leave above this row, in px. It is 0 unless you use keep: then rows are missing between a kept one and its neighbour.",
  },
  measure: {
    type: "(element: Element | null) => void",
    description: "The row's ref. The hook measures the element, and watches it for another height.",
  },
};

const returned: PropDocs<VirtualRows> = {
  items: { type: "VirtualRow[]", description: "The rows to draw, in order." },
  before: { type: "number", description: "Space to leave above the first of them, in px." },
  after: { type: "number", description: "Space to leave below the last, in px." },
  scrollToIndex: {
    type: '(index: number, options?: { align?: "start" | "center" | "end" | "nearest" }) => void',
    description:
      'Scrolls to a row at once, also to one that has never been drawn. align says where in the view it lands, "start" by default. "nearest" moves only as far as it must, which suits the arrow keys. It leaves the room that the scroller\'s scroll-padding asks for, as below a sticky header.',
  },
  atEnd: { type: "boolean", description: "true while the end of the list is in view." },
};

export default {
  kind: "hook",
  id: "use-virtual-rows",
  title: "useVirtualRows",
  description: "Works out which rows of a long list are on screen, with rows of any height.",
  category: "hooks",
  keywords: [
    "virtual list",
    "virtual scroll",
    "windowing",
    "long list",
    "large table",
    "chat scroll",
    "infinite list",
  ],
  imports: ["useVirtualRows"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `export function Names({ names }: { names: string[] }) {
  const box = useRef<HTMLDivElement>(null);
  const { items, before, after } = useVirtualRows({
    count: names.length,
    getKey: (index) => names[index] ?? index,
    estimate: 40,
    scroller: box,
  });

  return (
    <div ref={box} role="region" aria-label="Names" tabIndex={0} style={{ height: 400, overflowY: "auto" }}>
      <ul style={{ paddingTop: before, paddingBottom: after }}>
        {items.map(({ index, key, measure }) => (
          <li key={key} ref={measure} aria-setsize={names.length} aria-posinset={index + 1}>
            {names[index]}
          </li>
        ))}
      </ul>
    </div>
  );
}`,
  clientUsage: true,
  examples: [
    "use-virtual-rows-fixed-height",
    "use-virtual-rows-any-height",
    "use-virtual-rows-in-a-table",
    "use-virtual-rows-the-page-scrolls",
  ],
  exampleTitles: {
    "use-virtual-rows-any-height": "Any height, newest last",
    "use-virtual-rows-in-a-table": "In a table",
    "use-virtual-rows-the-page-scrolls": "The page scrolls",
  },
  notes: [
    {
      id: "when",
      title: "When you need it",
      text: "A few hundred rows are no trouble for a browser: draw them all. Rows that aren't drawn can't be found with the browser's own search, so offer a search of your own beside a long list.",
    },
    {
      id: "drawing",
      title: "Drawing the rows",
      text: "Rows stay in the normal flow. Leave `before` px above the first and `after` px below the last: as the list's padding, or as an empty row in a table. Give every row its `measure` as `ref`, and put the space between rows inside them, as padding: a margin isn't part of the height that is measured. The box needs a height of its own.",
    },
    {
      id: "changes",
      title: "When rows change",
      text: "What someone reads stays where it is when rows above it arrive, leave or grow. After a new sort order that is seldom what you want: call `scrollToIndex(0)` then.",
    },
    {
      id: "print",
      title: "On paper",
      text: "Printing draws all rows, up to 2,000. A box with a height cuts them off, so let it grow there, with a class such as `print:h-auto`.",
    },
  ],
  signature: "useVirtualRows(options: VirtualRowsOptions): VirtualRows",
  parameters: {
    "options.count": options.count,
    "options.getKey": options.getKey,
    "options.estimate": options.estimate,
    "options.scroller": options.scroller,
    "options.overscan": options.overscan,
    "options.initialCount": options.initialCount,
    "options.keep": options.keep,
    "options.anchor": options.anchor,
  },
  returns: {
    type: "VirtualRows",
    description: "What to draw now, and a way to go to a row.",
    rows: {
      items: returned.items,
      "items[].index": row.index,
      "items[].key": row.key,
      "items[].start": row.start,
      "items[].gap": row.gap,
      "items[].measure": row.measure,
      before: returned.before,
      after: returned.after,
      scrollToIndex: returned.scrollToIndex,
      atEnd: returned.atEnd,
    },
  },
  accessibility:
    "Say how long the list really is: `aria-setsize` and `aria-posinset` on the items of a list, `aria-rowcount` on a table and `aria-rowindex` on its rows. Put the index of the row that holds the focus in `keep`, or the focus is lost when that row scrolls away. The box that scrolls needs `tabIndex={0}` and a name, unless something in every row takes the focus. Home and End then go to the very start and end, which a browser alone misses while heights are still estimates. A key that your own code has handled with `preventDefault()` is left alone.",
  motion:
    "Nothing moves by itself. scrollToIndex goes there at once, also on a page with smooth scrolling.",
  size: {
    limit: 3800,
    why: "Rows of unknown height, a list that keeps its place when it changes, one that follows its end, and lists taller than a browser allows all share the same few numbers.",
  },
} as const satisfies Item;
