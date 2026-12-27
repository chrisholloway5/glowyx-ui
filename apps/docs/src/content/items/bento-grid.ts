import type {
  BentoGridOwnProps,
  BentoTileMediaOwnProps,
  BentoTileOwnProps,
  BentoTileTextOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { valuesNote } from "../shared/layout.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const grid: PropDocs<BentoGridOwnProps> = {
  columns: {
    type: "Responsive<number>",
    default: "{ base: 1, sm: 2, lg: 4 }",
    description: "How many equal columns there are.",
  },
  layout: {
    type: "Responsive<readonly string[]>",
    description:
      "A drawn plan: a text for each row, with the `area` of a tile for each column. From its width on it takes the place of `columns` and of the sizes. A dot is a cell that stays empty.",
  },
  rowHeight: {
    type: 'Responsive<"auto" | "equal" | number | string>',
    default: "44",
    description:
      "The least height of a row, which grows with what is in it. `equal` makes all rows as high as the highest. In one column each tile is as high as what is in it.",
  },
  gap: {
    type: "Responsive<number | string>",
    default: "4",
    description: "The room between the tiles.",
  },
  fill: {
    type: "boolean",
    default: "true",
    description: "Lets tiles grow over the room that is left beside and below them.",
  },
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    description:
      "The level of the tiles' titles. By default they are one below the title of the Section around the grid, and `h3` without one.",
  },
  respondTo: {
    type: '"screen" | "container"',
    default: '"screen"',
    description:
      "Whether the widths in the other props are widths of the screen or of the nearest container around the grid.",
  },
};

const tile: PropDocs<BentoTileOwnProps> = {
  size: {
    type: '"sm" | "wide" | "tall" | "lg" | "full"',
    default: '"sm"',
    description:
      "How much of the grid it takes: one cell, two beside each other, two below each other, two by two, or a whole row.",
  },
  columnSpan: {
    type: 'Responsive<number | "full">',
    description: "So many columns in place of those of `size`. Never more than there are.",
  },
  rowSpan: {
    type: "Responsive<number>",
    description: "So many rows in place of those of `size`.",
  },
  area: { type: "string", description: "Its name in the `layout` of the grid." },
  variant: {
    type: '"surface" | "muted" | "glow" | "primary" | "plain"',
    default: '"surface"',
    description:
      "The surface: that of a card, a quiet one, a card with light from the side of its picture, the brand's colour, or none.",
  },
  href: {
    type: "string",
    description:
      "Makes the whole tile one link, which is called by the title of its BentoTileText. Buttons in it still work.",
  },
};

const media: PropDocs<BentoTileMediaOwnProps> = {
  placement: {
    type: '"top" | "bottom" | "side" | "behind"',
    default: '"top"',
    description:
      "Above the words, below them, at the end of their lines, or behind them. At the side it needs a tile of 24rem: in a narrower one it is below.",
  },
  fade: {
    type: "boolean",
    default: "false",
    description: "Lets it run out towards the words.",
  },
};

const text: PropDocs<BentoTileTextOwnProps> = {
  title: { type: "ReactNode", description: "What the tile is about, as a heading." },
  description: { type: "ReactNode", description: "A sentence or two about it." },
  icon: {
    type: "ReactNode",
    description: "A small picture at the head of the tile. A screen reader passes over it.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"sm"', description: "The size of the title." },
  align: {
    type: '"start" | "center"',
    default: '"start"',
    description: "Where the lines begin.",
  },
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    description: "The level of this title, in place of the grid's.",
  },
};

export default {
  kind: "component",
  id: "bento-grid",
  title: "Bento Grid",
  description: "Tiles of different sizes that always close to a full rectangle.",
  category: "layout",
  keywords: [
    "bento",
    "bento box",
    "feature grid",
    "tiles",
    "mosaic",
    "grid areas",
    "dashboard tiles",
  ],
  imports: ["BentoGrid", "BentoTile", "BentoTileMedia", "BentoTileText"],
  usage: `<BentoGrid>
  <BentoTile size="lg" href="/harbour">
    <BentoTileMedia>
      <img src="/harbour.jpg" alt="" />
    </BentoTileMedia>
    <BentoTileText title="The harbour" description="All boats in one list." />
  </BentoTile>
  <BentoTile>
    <BentoTileText title="Weather" description="Wind and tide on the day." />
  </BentoTile>
</BentoGrid>`,
  examples: [
    "bento-grid-basic",
    "bento-grid-layout",
    "bento-grid-media",
    "bento-grid-links",
    "bento-grid-closes",
  ],
  exampleTitles: {
    "bento-grid-layout": "A drawn plan for each width",
    "bento-grid-media": "Pictures and small charts",
    "bento-grid-links": "Tiles that lead somewhere",
    "bento-grid-closes": "It closes when a tile goes",
  },
  panel: {
    example: "bento-grid-basic",
    stage: "wide",
    controls: {
      BentoGrid: { layout: false, headingLevel: false, respondTo: false },
      BentoTile: { area: false, href: false },
      // A tile looks for its media among its own children, and wouldn't know it with a panel round it.
      BentoTileMedia: { placement: false, fade: false },
    },
  },
  notes: [
    {
      id: "closes",
      title: "How it closes",
      text: "A tile is never wider than the grid. What is then still empty goes to the tiles next to it: first those at the left of a hole grow over it, then those above. So you give sizes once, and leave tiles out when there is nothing to say in them. It is worked out while the page is drawn, for each width at which something changes, so a server sends it and nothing moves later. The order stays yours: no tile is pulled forward into a hole, as `dense` would do, because Tab and a screen reader would then go another way than the eye. In the rare case of a hole that no tile can take, a warning in development says where it is.",
    },
    {
      id: "plan",
      title: "A plan of your own",
      text: "Where the sizes don't give the picture you have in mind, draw it with `layout`. Give each tile an `area`, and write the names in rows and columns, for one width or for several. If a tile is left out, its neighbours in the plan take its room. Tiles that the plan doesn't name go below it. With a plan the eye may find another order than the page has: write the tiles in the order in which they should be read.",
      code: '<BentoGrid layout={{ base: ["a a", "b c"], lg: ["a a b", "a a c"] }}>\n  <BentoTile area="a">…</BentoTile>\n  <BentoTile area="b">…</BentoTile>\n  <BentoTile area="c">…</BentoTile>\n</BentoGrid>',
    },
    {
      id: "own-tiles",
      title: "Tiles as components of your own",
      text: "The grid reads `size`, `columnSpan`, `rowSpan` and `area` from its own children, also through fragments. If a child is a component of yours with a tile in it, give that component the same props and hand them on. A tile reads the `placement` of its BentoTileMedia in the same way. If it may draw nothing, leave it out of the grid instead: the grid can't know that it stays empty.",
      code: 'function Weather({ size }: { size?: "sm" | "wide" }) {\n  return (\n    <BentoTile size={size}>\n      <BentoTileText title="Weather" />\n    </BentoTile>\n  );\n}\n\n<BentoGrid>{hasWeather && <Weather size="wide" />}</BentoGrid>',
    },
    {
      id: "media",
      title: "What fits into a tile",
      text: "An `img`, `svg`, `picture`, `video` or `Image` directly in BentoTileMedia fills it, at least 10rem high, and is cut to it. Anything else, such as a chart or a small list, keeps its own height. Nothing in a tile is cut off for want of room: with more words, or larger letters, the row grows.",
    },
    {
      id: "router",
      title: "With the link of a router",
      text: "Leave `href` out and put a LinkOverlay into the title. The tile is its area.",
      code: '<BentoTileText\n  title={<LinkOverlay render={<RouterLink to="/harbour" />}>The harbour</LinkOverlay>}\n/>',
    },
    valuesNote,
  ],
  props: [
    {
      component: "BentoGrid",
      rows: { ...grid, render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
    {
      component: "BentoTile",
      rows: { ...tile, render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
    {
      component: "BentoTileMedia",
      rows: { ...media, render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
    {
      component: "BentoTileText",
      rows: { ...text, render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      variant: ["surface", "muted", "glow", "primary", "plain"],
      placement: ["top", "bottom", "side", "behind"],
    },
    except: [
      {
        when: { variant: ["muted", "glow", "primary", "plain"], placement: ["behind"] },
        why: "The picture covers the surface, so they all look like the first one.",
      },
    ],
  },
  size: {
    limit: 4_200,
    why: "It is four parts, and on the brand's surface all colours of what stands there are swapped.",
  },
  accessibility:
    "With `render={<ul />}` the grid is a list and each tile an item of it; otherwise they are plain boxes, since a tile is no article. Titles are headings one level below the section's. A tile with `href` is one link that is called by its title, its focus ring goes round the whole tile, and other buttons in it are reached and pressed by themselves. Tab and a screen reader go through the tiles in the order in which they are written, at every width. Words on a picture have a contrast of at least 4.5:1, whatever it shows.",
  motion:
    "The light of a `glow` tile and the picture of a linked one get a little brighter under the pointer. With reduced motion they do so at once.",
} as const satisfies Item;
