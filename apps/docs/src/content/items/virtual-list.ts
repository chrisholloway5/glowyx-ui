import type {
  VirtualListGroup,
  VirtualListHandle,
  VirtualListOwnProps,
  VirtualListRange,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<VirtualListOwnProps<unknown>> = {
  items: {
    type: "readonly Item[]",
    description: "Required. All items, also those that aren't drawn.",
  },
  getKey: {
    type: "(item: Item, index: number) => string | number",
    description:
      "Required. What tells an item from the others. It has to stay the same when the item moves: heights and the place in the list are remembered by it.",
  },
  children: {
    type: "(item: Item, index: number) => ReactNode",
    description: "Required. Draws one item.",
  },
  label: { type: "string", description: "Required. Names the list for screen readers." },
  estimate: {
    type: "number | ((item: Item, index: number) => number)",
    default: "48",
    description:
      "The height of an item that hasn't been drawn yet, in px. The nearer the truth, the steadier the scrollbar.",
  },
  strategy: {
    type: '"auto" | "window" | "css"',
    default: '"auto"',
    description:
      "window keeps only the items near the view in the page. css keeps all of them there and lets the browser skip the work for those out of view. auto takes css for up to 500 items.",
  },
  height: {
    type: "number | string",
    description: "The box's height. A class such as h-96 or max-h-96 does the same.",
  },
  page: {
    type: "boolean",
    default: "false",
    description: "The page scrolls, and the list has no box of its own.",
  },
  anchor: {
    type: '"start" | "end"',
    default: '"start"',
    description:
      "end starts at the last item, and follows new ones for as long as the list is scrolled to its end.",
  },
  overscan: {
    type: "number",
    default: "6",
    description: "Rows drawn above and below those in view.",
  },
  gap: { type: "number", default: "0", description: "The room between items, in px." },
  columns: {
    type: '1 | "auto"',
    default: "1",
    description:
      "auto puts as many columns side by side as fit. It has no effect together with groups.",
  },
  minColumnWidth: {
    type: "number",
    default: "240",
    description:
      'With columns="auto", the least width of a column, in px at the normal text size. It grows with the text.',
  },
  groups: {
    type: "readonly VirtualListGroup[]",
    description:
      "Headings between the items, in order. That of the group in view stays at the top.",
  },
  header: { type: "ReactNode", description: "Scrolls along above the items." },
  footer: { type: "ReactNode", description: "Scrolls along below the items." },
  empty: {
    type: "ReactNode",
    default: '"Nothing here yet"',
    description: "What stands in place of the items when there are none. null shows nothing.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description:
      'More items are on their way: a spinner shows where they will come. With anchor="end" that is the top.',
  },
  loadingLabel: {
    type: "string",
    default: '"Loading"',
    description: "What a screen reader reads for the spinner.",
  },
  initialKey: {
    type: "string | number",
    description: "The key of the item to begin at, for coming back to a page.",
  },
  onVisibleRangeChange: {
    type: "(range: VirtualListRange) => void",
    description: "Called when other items come into view, such as to load more near the end.",
  },
  ordered: {
    type: "boolean",
    default: "false",
    description: "The order counts: an ol and not a ul.",
  },
  handleRef: {
    type: "Ref<VirtualListHandle>",
    description: "Gets the functions that scroll to an item. See below.",
  },
};

const handle: PropDocs<VirtualListHandle> = {
  scrollToIndex: {
    type: '(index: number, options?: { align?: "start" | "center" | "end" | "nearest" }) => void',
    description:
      "Scrolls to an item at once, also to one that has never been drawn. align says where in the view it lands.",
  },
  scrollToKey: {
    type: "(key: string | number, options?) => void",
    description: "The same by an item's key. Does nothing when no item has it.",
  },
};

const group: PropDocs<VirtualListGroup> = {
  index: { type: "number", description: "The place of the group's first item in items." },
  label: { type: "ReactNode", description: "The heading, in one line." },
};

const range: PropDocs<VirtualListRange> = {
  first: { type: "number", description: "The place of the first item in view." },
  last: { type: "number", description: "The place of the last one." },
};

export default {
  kind: "component",
  id: "virtual-list",
  title: "Virtual List",
  description: "Shows thousands of rows smoothly by drawing only those near the view.",
  category: "data-display",
  keywords: [
    "windowing",
    "virtual scroll",
    "infinite list",
    "long list",
    "content-visibility",
    "chat",
    "sticky headers",
  ],
  imports: ["VirtualList"],
  usage: `export function Songs({ songs }: { songs: { id: string; title: string }[] }) {
  return (
    <VirtualList
      items={songs}
      getKey={(song) => song.id}
      estimate={40}
      label="Songs"
      className="h-96"
    >
      {(song) => <p className="px-4 py-2">{song.title}</p>}
    </VirtualList>
  );
}`,
  clientUsage: true,
  examples: [
    "virtual-list-basic",
    "virtual-list-any-height",
    "virtual-list-newest-below",
    "virtual-list-grid",
    "virtual-list-groups",
    "virtual-list-find-in-page",
  ],
  exampleTitles: {
    "virtual-list-basic": "Ten thousand names",
    "virtual-list-any-height": "Rows of any height",
    "virtual-list-newest-below": "A log that follows its end",
    "virtual-list-grid": "Cards in as many columns as fit",
    "virtual-list-groups": "Contacts under their letters",
    "virtual-list-find-in-page": "All rows in the page",
  },
  notes: [
    {
      id: "height",
      title: "The box needs a height",
      text: 'A list without one is as tall as all its items and has nothing to scroll. Give it `height`, or a class such as `h-96` or `max-h-96`. In a flex column that has a height itself, `className="flex-1"` fills what is left. When the whole page scrolls, set `page`.',
    },
    {
      id: "find",
      title: "Searching the page",
      text: 'With `strategy="window"` most items aren\'t in the page, so Ctrl+F finds only what is drawn, and copying and saving the page take no more than that. Offer a search of your own beside such a list, and go to the hit with `scrollToKey`. With `strategy="css"` the browser\'s own search works. It draws every item once, so it is good for a few thousand, and not for a hundred thousand. Up to 500 items it is what you get by default.',
    },
    {
      id: "state",
      title: "State inside an item",
      text: "With `window`, an item that scrolls away leaves the page and forgets its state, such as whether it was opened. Keep that in your data. The item with the focus stays.",
    },
    {
      id: "loading-more",
      title: "Loading more",
      text: "`onVisibleRangeChange` says which items are in view. Ask for the next ones a little before the end, and set `loading` meanwhile. Items that arrive in front move nothing on screen.",
      code: "<VirtualList\n  items={posts}\n  loading={isFetching}\n  onVisibleRangeChange={({ last }) => {\n    if (last > posts.length - 20 && hasMore && !isFetching) fetchMore();\n  }}\n>",
    },
    {
      id: "return",
      title: "Coming back to a page",
      text: "Remember the key of the first item in view when somebody leaves, and give it as `initialKey` when they return. The items have to be there by then.",
    },
  ],
  props: [
    {
      component: "VirtualList",
      rows: { ...props, render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
    { component: "VirtualListHandle", rows: handle },
    { component: "VirtualListGroup", rows: group },
    { component: "VirtualListRange", rows: range },
  ],
  variants: {
    axes: {
      columns: ["1", "auto"],
      groups: ["off", "on"],
      state: ["ready", "scrolled", "loading-more", "empty"],
    },
    except: [
      { when: { columns: ["auto"], groups: ["on"] }, why: "Groups are lists of one column." },
      {
        when: { groups: ["on"], state: ["empty"] },
        why: "Without items there are no groups either.",
      },
      {
        when: { columns: ["auto"], state: ["empty"] },
        why: "Without items there are no columns either.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action:
        "Goes to the box when it scrolls and nothing in it takes the focus, else into the items.",
    },
    { keys: "Up / Down / Page Up / Page Down", action: "Scroll the box." },
    { keys: "Home / End", action: "Go to the very first and the very last item." },
  ],
  accessibility:
    'Every item says its place and the true length of the list, so a screen reader reads "4,210 of 10,000" although only a few are in the page. With groups, each group is a list of its own, named by its heading and counted for itself. The box is a region with the label as its name. The item with the focus and its two neighbours stay in the page when they scroll away, so that Tab goes on from there.',
  motion:
    "Nothing moves by itself. Going to an item happens at once, also on a page with smooth scrolling.",
  size: {
    limit: 4300,
    why: "A list, a grid and groups with sticky headings, by the browser's own way or by drawing few, share the focus, the search for an item and the place on screen.",
  },
} as const satisfies Item;
