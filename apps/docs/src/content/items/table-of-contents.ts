import type {
  TableOfContentsLinkOwnProps,
  TableOfContentsListOwnProps,
  TableOfContentsOwnProps,
  TableOfContentsProgressOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rootProps: PropDocs<TableOfContentsOwnProps> = {
  items: {
    type: "readonly { id: string; label: string; level?: number }[]",
    description:
      "The headings, when they are known. The list is then in the server's HTML. The id is that of the heading on the page, and the level 2 for an h2.",
  },
  from: {
    type: "RefObject<HTMLElement | null> | string",
    default: '"main"',
    description:
      "Without items: where to collect the headings, as a ref to the text or a selector. It happens in the browser, and again whenever the text changes.",
  },
  levels: {
    type: "readonly number[]",
    default: "[2, 3]",
    description: "Which levels are collected.",
  },
  label: {
    type: "string",
    default: '"On this page"',
    description: "Its heading, the words on the bar, and the name of the landmark.",
  },
  variant: {
    type: '"line" | "dots" | "plain"',
    default: '"line"',
    description:
      "How the section one reads is marked: line moves a light along a line, plain sets the name in heavier text, and dots shows a small mark for each heading with its name in a tooltip.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description:
      "The size of the text, and the least height of a link: 28 or 32px, 44px under a finger.",
  },
  phone: {
    type: '"disclosure" | "hidden"',
    default: '"disclosure"',
    description:
      "What it is on a narrow screen: a bar that sticks to the top, shows the current section and unfolds, or nothing.",
  },
  wideFrom: {
    type: '"always" | "md" | "lg" | "xl" | "never"',
    default: '"lg"',
    description:
      "From which width of the screen the list stands beside the text. Give it the width at which your layout gets its second column. never makes it a bar everywhere, and always a list.",
  },
  min: {
    type: "number",
    default: "2",
    description: "With fewer headings than this, nothing is drawn.",
  },
  trackHash: {
    type: "boolean",
    default: "false",
    description:
      "Keeps the address on the section one reads, so that a copied address leads there. It replaces the address and adds no steps to the history.",
  },
  target: {
    type: "RefObject<HTMLElement | null>",
    description: "The element that scrolls, when it isn't the page.",
  },
};

const listProps: PropDocs<TableOfContentsListOwnProps> = {
  children: {
    type: "ReactNode",
    description:
      "li elements with a TableOfContentsLink in each, for a list you write yourself. By default all items, nested by level.",
  },
};

const linkProps: PropDocs<TableOfContentsLinkOwnProps> = {
  href: {
    type: "string",
    description:
      'Required. The address of the heading on this page, such as "#install". The heading has to be among the items for the link to become the current one.',
  },
};

const progressProps: PropDocs<TableOfContentsProgressOwnProps> = {
  of: {
    type: "RefObject<HTMLElement | null>",
    description:
      "The text whose reading is shown. By default the nearest element around all headings, which is mostly the article.",
  },
};

export default {
  kind: "component",
  id: "table-of-contents",
  title: "Table of Contents",
  description: "Lists a page's headings beside the text and marks the one being read.",
  category: "navigation",
  keywords: ["toc", "on this page", "scroll spy", "anchor links", "headings", "outline", "docs"],
  imports: ["TableOfContents"],
  usage:
    'export function Contents() {\n  return (\n    <TableOfContents\n      items={[\n        { id: "install", label: "Install", level: 2 },\n        { id: "first-steps", label: "First steps", level: 2 },\n        { id: "themes", label: "Themes", level: 3 },\n      ]}\n    />\n  );\n}',
  examples: [
    "table-of-contents-basic",
    "table-of-contents-bar",
    "table-of-contents-from-headings",
    "table-of-contents-with-progress",
    "table-of-contents-dots",
  ],
  exampleTitles: {
    "table-of-contents-bar": "A bar that unfolds",
    "table-of-contents-from-headings": "Collected from the page",
    "table-of-contents-with-progress": "How far one has read",
  },
  notes: [
    {
      id: "layout",
      title: "Where it goes",
      text: "Put it before the text in the code, and on a wide screen in a column beside it. It sticks to the top by itself, below bars that say how high they are through `--glowyx-inset-top` or `--glowyx-sticky-top`. Let the grid begin only at the width of the second column: in a grid, the bar of a phone would only stick inside its own row.",
      code: '<div className="lg:grid lg:grid-cols-[minmax(0,1fr)_14rem] lg:gap-10">\n  <TableOfContents items={items} className="lg:order-last" />\n  <article>…</article>\n</div>',
    },
    {
      id: "headings",
      title: "Known or collected",
      text: 'Give it `items` where you can: the links are then there before any script. Without them it collects the headings in `main`, or in what `from` names. A heading without an id gets one made of its words, in any script, and a number when two are alike. Icons, buttons and a `#` link in a heading are left out. So are headings in a closed `details`, in a hidden tab, or in anything with `data-toc="off"`. `useHeadings(ref)` gives you the same list for other uses.',
      code: "const text = useRef<HTMLElement>(null);\nconst headings = useHeadings(text, { levels: [2] });",
    },
    {
      id: "fixed-header",
      title: "Below a fixed header",
      text: "A heading counts as reached where a link to it stops, so the page needs to know about your header. If it isn't one of ours, say it in CSS. The bar on a phone adds its own height to that.",
      code: "html {\n  scroll-padding-top: 5rem;\n}",
      lang: "css",
    },
  ],
  props: [
    { component: "TableOfContents", rows: rootProps, inherits: partsNote },
    { component: "TableOfContentsList", rows: listProps },
    { component: "TableOfContentsLink", rows: linkProps },
    { component: "TableOfContentsProgress", rows: progressProps },
  ],
  size: {
    limit: 5_400,
    why: "Four parts and a hook that reads the headings out of a page, in a list that is also a bar with a panel on phones.",
  },
  variants: {
    axes: {
      variant: ["line", "dots", "plain"],
      size: ["sm", "md"],
      phone: ["hidden", "disclosure"],
    },
    except: [
      {
        when: { phone: ["disclosure"], variant: ["dots", "plain"] },
        why: "A closed bar looks the same with each.",
      },
      {
        when: { phone: ["disclosure"], size: ["sm"] },
        why: "The bar has one height, that of a finger.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the links, and on a narrow screen to the bar first." },
    { keys: "Enter", action: "Goes to the heading, and the focus with it." },
    { keys: "Enter or Space", action: "On the bar: unfolds the list and folds it again." },
    { keys: "Escape", action: "Folds the list, and the focus returns to the bar." },
  ],
  accessibility:
    'A nav named by its heading, with lists in lists as the headings are nested, and `aria-current="location"` on one link. A link moves the focus to its heading, so the next Tab goes on from there. Nothing is announced while one scrolls. The bar is a button with `aria-expanded`. The current entry is also marked by a line, a longer dot or heavier text, not by colour alone. The names behind the dots are always there for screen readers. The progress line is decoration.',
  motion:
    "The light glides to the next entry over 150 ms, and a click scrolls smoothly. With reduced motion both are there at once.",
  variables: [
    {
      name: "--glowyx-table-of-contents-fill",
      type: "color",
      default: "var(--primary)",
      description: "The line beside the current heading, and the one that shows how much was read.",
      part: ["table-of-contents-light", "table-of-contents-read", "table-of-contents-dot"],
    },
  ],
} as const satisfies Item;
