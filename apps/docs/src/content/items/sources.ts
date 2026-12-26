import type {
  SourceItemOwnProps,
  SourcesLabels,
  SourcesOwnProps,
  SourcesTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const sourcesProps: PropDocs<SourcesOwnProps> = {
  variant: {
    type: '"stack" | "cards" | "list"',
    default: '"stack"',
    description:
      "How the sources look once they are open: short rows in a box, tiles, or rows with their number in front and room for a passage.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "How large the text is." },
  labels: {
    type: "Partial<SourcesLabels>",
    description: "The words it writes itself, for another language.",
  },
};

const triggerProps: PropDocs<SourcesTriggerOwnProps> = {
  count: {
    type: "number",
    description:
      "How many sources there are. Needed only where they can't be counted, because a component of yours holds them.",
  },
};

const itemProps: PropDocs<SourceItemOwnProps> = {
  title: {
    type: "string | null",
    description: "Its title, as the page gives it. Default: its address.",
  },
  href: {
    type: "string | null",
    description:
      "Its address. One that isn't safe to follow, such as javascript:…, leaves the source as text. A link to another site opens a new tab.",
  },
  index: {
    type: "number",
    description:
      "Its number, by which the answer names it. Default: its place in the list, from 1.",
  },
  host: {
    type: "string",
    description: "Where it comes from, in place of the name of the site, such as Page 12.",
  },
  icon: {
    type: "ReactNode",
    description: "A picture or an icon. Default: the first letter of the site.",
  },
  date: {
    type: "string",
    description:
      "When it was written. A day such as 2026-12-24 is put in the reader's own form, any other text stays.",
  },
  quote: {
    type: "string",
    description:
      "The passage that was used. In the list a long one is cut at four lines and opens, in a tile it is cut at three.",
  },
  score: {
    type: "number | null",
    description: "How well the passage fits the question, from 0 to 1. It is shown in percent.",
  },
  used: {
    type: "boolean",
    default: "true",
    description: "false for a source that was read and not quoted. It then says so.",
  },
  target: {
    type: "string",
    default: '"_blank" for another site',
    description: "Where the link opens.",
  },
  render: {
    type: "ReactElement | (props) => ReactElement",
    description:
      "Another element for the link: that of your router, or a button that opens the document. A source with an address that was refused stays text all the same.",
  },
};

const labels: PropDocs<SourcesLabels> = {
  count: {
    type: "(count: number) => string",
    default: '"4 sources"',
    description: "On the button.",
  },
  score: {
    type: "(percent: number) => string",
    default: '"92% match"',
    description: "How well a passage fits.",
  },
  unused: {
    type: "string",
    default: '"Not quoted"',
    description: "For a source with used={false}.",
  },
  untitled: {
    type: "string",
    default: '"Untitled"',
    description: "For a source without a title and an address.",
  },
  newTab: {
    type: "string",
    default: '"opens in a new tab"',
    description: "Said by screen readers at a link that does.",
  },
  more: { type: "string", default: '"Show more"', description: "Opens a long passage." },
  less: { type: "string", default: '"Show less"', description: "Folds it again." },
  quoteOf: {
    type: "(title: string) => string",
    default: '"of Opening hours"',
    description: "Said by screen readers after those two.",
  },
};

export default {
  kind: "component",
  id: "sources",
  title: "Sources",
  description: "The pages and documents an answer stands on, as a short list that opens.",
  category: "ai",
  keywords: ["citations", "references", "links", "web search", "retrieval", "answer"],
  imports: ["SourceItem", "Sources", "SourcesList", "SourcesTrigger"],
  usage:
    '<Sources>\n  <SourcesTrigger />\n  <SourcesList>\n    <SourceItem title="Tides of the west coast" href="https://tides.example/west" />\n    <SourceItem title="Harbour rules" href="https://harbour.example/rules" />\n  </SourcesList>\n</Sources>',
  examples: ["sources-basic", "sources-cards", "sources-passages", "sources-documents"],
  exampleTitles: {
    "sources-basic": "Pages behind one button",
    "sources-cards": "Tiles",
    "sources-passages": "Passages with their score",
    "sources-documents": "Documents that open in a dialog",
  },
  picture: { press: "4 sources" },
  notes: [
    {
      id: "addresses",
      title: "Addresses nobody has checked",
      text: "The titles and addresses of an answer come from a model or from strangers' pages. An address that would run a script, or that hides where it leads, is shown as text and never as a link. A site whose name has foreign letters that pass for English ones shows the form that gives it away, such as xn--pple-43d.com.",
    },
    {
      id: "icons",
      title: "Icons of the sites",
      text: "No icon is fetched by itself: asking an icon service for it would tell that service what your people read. Give `icon` a picture from your own server, or leave the first letter of the site.",
    },
    {
      id: "numbers",
      title: "Numbers in the answer",
      text: "A source has the number of its place, so put new ones at the end while the answer is written. To jump from a number in the text to its source, give the source an `id` and link to it. The list has to be open for that.",
      code: '<SourceItem id="source-3" index={3} title={page.title} href={page.url} />',
    },
  ],
  props: [
    {
      component: "Sources",
      rows: sourcesProps,
      inherits: {
        text: "Also takes open, defaultOpen, onOpenChange and the other props of Collapsible. See",
        label: "Collapsible",
        href: "/docs/components/collapsible/",
      },
    },
    {
      component: "SourcesTrigger",
      rows: triggerProps,
      inherits: {
        text: "Its other props go to a CollapsibleTrigger. Children take the place of the icons and the count. See",
        label: "Collapsible",
        href: "/docs/components/collapsible/",
      },
    },
    {
      component: "SourcesList",
      rows: { render: renderRow, className: classNameRow },
      inherits: {
        ...renderNote("ol"),
        text: "Takes any attribute of an ordered list. More on render in",
      },
    },
    { component: "SourceItem", rows: itemProps },
    { component: "SourcesLabels", rows: labels },
  ],
  variants: {
    axes: {
      variant: ["stack", "cards", "list"],
      size: ["sm", "md"],
      open: ["open", "closed"],
    },
    except: [
      {
        when: { variant: ["cards", "list"], open: ["closed"] },
        why: "Closed, all three look the same.",
      },
    ],
  },
  size: {
    limit: 3_600,
    why: "Three looks, addresses that are checked, passages that open and scores are one list.",
  },
  keyboard: [
    { keys: "Enter, Space", action: "On the button: opens the list, and closes it." },
    { keys: "Tab", action: "Goes from source to source while the list is open." },
  ],
  accessibility:
    "A button that says how many sources there are and whether they are open, and an ordered list. A link is named after its title and its site, and says if it opens a new tab. How well a passage fits is written in percent, not only drawn as a bar. The icons are left out for screen readers. More than eight tiles stand in one row that scrolls, and that the arrow keys move once it has the focus.",
  motion: "The list unfolds as Collapsible does, and opens at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-sources-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the frame, or of each card.",
      part: ["source-item", "sources-list"],
    },
  ],
} as const satisfies Item;
