import type { GridOwnProps, MasonryOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { layoutItemRows, valuesNote } from "../shared/layout.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const masonryProps: PropDocs<
  Omit<MasonryOwnProps<unknown>, "respondTo"> &
    Pick<GridOwnProps, "padding" | "paddingX" | "paddingY">
> = {
  items: {
    type: "readonly Item[]",
    description: "What the cards show, in the order in which people read it.",
  },
  children: {
    type: "ReactNode | ((item: Item, index: number) => ReactNode)",
    description: "Draws the card of one item. Without items, the cards themselves.",
  },
  getKey: {
    type: "(item: Item, index: number) => Key",
    description:
      "What tells an item from the others. Without it, a text or a number is its own key, and any other item goes by its place in the list: then a card that is taken out lets the state of all after it move on by one.",
  },
  columns: {
    type: "Responsive<number>",
    description: "So many columns, or a number for each width.",
  },
  minItemWidth: {
    type: "Responsive<number | string>",
    default: "64",
    description:
      "Makes as many equal columns as fit, each at least this wide, where columns isn't set.",
  },
  maxColumns: {
    type: "number",
    description: "At most so many columns with minItemWidth, however wide the page is.",
  },
  gap: {
    type: "Responsive<number | string>",
    default: "6",
    description: "The room between the cards, in both directions.",
  },
  order: {
    type: '"balanced" | "rows"',
    default: '"balanced"',
    description:
      "balanced puts the next card into the shortest column. rows deals the cards out in turn, so that each row reads in order, and the columns end where they end.",
  },
  tolerance: {
    type: "number",
    default: "16",
    description:
      "How much shorter than the next column another one has to be before a card goes there, in px. More keeps the order nearer to the rows, less keeps the columns nearer to one length.",
  },
  estimate: {
    type: "(item: Item, index: number) => number",
    description:
      "About how high a card will be, in px. A server packs the cards by that, so that little moves later. For items with columns.",
  },
  animate: {
    type: "boolean",
    default: "false",
    description: "Fades new cards in, and lets the others glide when some come or go.",
  },
  padding: {
    type: "Responsive<number | string>",
    description: "The room inside the edges.",
  },
  paddingX: {
    type: "Responsive<number | string>",
    description: "The room inside the start and end edges, in place of padding.",
  },
  paddingY: {
    type: "Responsive<number | string>",
    description: "The room inside the top and bottom edges, in place of padding.",
  },
};

export default {
  kind: "component",
  id: "masonry",
  title: "Masonry",
  description: "Packs cards of different heights into columns without holes between them.",
  category: "layout",
  keywords: [
    "masonry layout",
    "card wall",
    "waterfall",
    "pinboard",
    "grid lanes",
    "uneven cards",
    "columns",
  ],
  imports: ["Masonry"],
  usage: `export function GuestBook() {
  return (
    <Masonry columns={{ base: 1, sm: 2, lg: 3 }} gap={4}>
      <p>Quiet.</p>
      <p>We came for one night and stayed for four. The bread is baked in the house.</p>
      <p>See you in May!</p>
    </Masonry>
  );
}`,
  examples: ["masonry-basic", "masonry-pictures", "masonry-by-width", "masonry-adding"],
  exampleTitles: {
    "masonry-pictures": "Pictures in their own shapes",
    "masonry-by-width": "As many columns as fit",
    "masonry-adding": "More at the end",
  },
  panel: { example: "masonry-basic", stage: "wide" },
  notes: [
    {
      id: "order",
      title: "Which card goes where",
      text: '`order="balanced"` puts the next card into the column that ends highest up. Columns that are less than `tolerance` apart count as equal, and then the next one in the row has it, so cards of nearly one height stay in rows. `order="rows"` deals them out in turn, whatever their height: take it where the order is what matters, such as with dates.',
    },
    {
      id: "what-moves",
      title: "What moves when something changes",
      text: "A card that gets higher, such as one whose picture has loaded, moves only those below it in its own column. Cards that come at the end move none. If one is taken out, those after it are placed anew. Cards further down than the window may change their column any time. The elements stay where they are in the page, also when the number of columns changes: a video plays on, and a field keeps its text and the focus.",
    },
    {
      id: "on-a-server",
      title: "Before the script runs",
      text: "A browser that packs grids itself needs no script for it. For the others a server sends a plain grid, in which each row is as high as its highest card, and the holes close once the page wakes. With `items`, `columns` and an `estimate` the server closes most of them itself. The guesses only have to be right to each other: if a picture is twice as high as a text, say so. A guess never lets two cards lie on each other.",
      code: "<Masonry\n  items={photos}\n  columns={{ base: 2, lg: 4 }}\n  // A column is about 280 px wide.\n  estimate={(photo) => (280 * photo.height) / photo.width}\n>\n  {(photo) => <Photo photo={photo} />}\n</Masonry>",
    },
    {
      id: "pictures",
      title: "Pictures",
      text: "Give each picture its shape, by `width` and `height` or an `aspect-ratio`. Its card has its height then before the file is loaded, and nothing moves. For photos that should all end on one line, a Photo Grid has rows of even height.",
    },
    {
      id: "how-many",
      title: "How many cards",
      text: "All cards are in the page and each is measured. That is fine for some hundreds. Load more at the end as people ask for them, and for thousands take a Virtual List.",
    },
    valuesNote,
  ],
  props: [
    {
      component: "Masonry",
      rows: { ...masonryProps, ...layoutItemRows, render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      columns: [2, 3, 4],
      order: ["balanced", "rows"],
      animate: [false, true],
    },
  },
  accessibility:
    'The cards are read out and reached with Tab in the order of your list. On the page they stand near that order, and with `order="rows"` just in it. Columns of CSS would read down the first one before the second. Pass `render={<ul />}`, and each card is a list item: a screen reader says how many there are. With reduced motion nothing glides or fades. New cards aren\'t announced: say how many there are now in a `role="status"`, as the last example does.',
} as const satisfies Item;
