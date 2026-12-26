import type { NextLinkOwnProps, PreviousLinkOwnProps, PreviousNextOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<PreviousNextOwnProps> = {
  label: {
    type: "string",
    default: '"More pages"',
    description:
      "The name of the landmark. Leave out the word navigation: a screen reader adds it.",
  },
  variant: {
    type: '"card" | "plain"',
    default: '"card"',
    description: "card draws a box round each link, plain a line above both.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "How large the links are." },
  shortcuts: {
    type: "boolean",
    default: "false",
    description:
      "Lets the left and the right arrow key turn the page, unless the key is needed where the focus is.",
  },
};

const link = {
  title: {
    type: "string",
    description:
      "Required. The name of the page it leads to. It wraps, and is cut after three lines.",
  },
  section: {
    type: "ReactNode",
    description: "The part of the book or the group of pages it is in, in small print below.",
  },
  image: {
    type: "ReactNode",
    description:
      "A small picture at the outer side. Give it an empty alt, since the title names the page already.",
  },
} as const;

const previousProps: PropDocs<PreviousLinkOwnProps> = {
  ...link,
  label: { type: "string", default: '"Previous"', description: "The words before the title." },
};
const nextProps: PropDocs<NextLinkOwnProps> = {
  ...link,
  label: { type: "string", default: '"Next"', description: "The words before the title." },
};

export default {
  kind: "component",
  id: "previous-next",
  title: "Previous and Next",
  description: "Links at the end of an article to the one before and the one after.",
  category: "navigation",
  keywords: ["prev next", "article navigation", "chapters", "docs pager", "pagination"],
  imports: ["NextLink", "PreviousLink", "PreviousNext"],
  usage:
    '<PreviousNext>\n  <PreviousLink href="/docs/installation" title="Installation" />\n  <NextLink href="/docs/first-page" title="Your first page" />\n</PreviousNext>',
  examples: [
    "previous-next-basic",
    "previous-next-picture",
    "previous-next-only-next",
    "previous-next-article-end",
  ],
  exampleTitles: {
    "previous-next-picture": "With small pictures",
    "previous-next-only-next": "On the first page",
    "previous-next-article-end": "With a link to edit, and arrow keys",
  },
  notes: [
    {
      id: "one-of-them",
      title: "On the first and the last page",
      text: "Leave out the link that leads nowhere. The other one stays at its own side, since the place says as much as the arrow. With neither there is no landmark at all.",
      code: "<PreviousNext>\n  {previous && <PreviousLink href={previous.href} title={previous.title} />}\n  {next && <NextLink href={next.href} title={next.title} />}\n</PreviousNext>",
    },
    {
      id: "router-links",
      title: "Your router's link",
      text: "Pass it in `render`. The arrow keys follow it as a press does.",
      code: '<NextLink title="Your first page" render={<Link href="/docs/first-page" />} />',
    },
    {
      id: "arrow-keys",
      title: "Arrow keys",
      text: "With `shortcuts` they do nothing while the focus is in a field, on a slider, a tab or a menu, in a row that scrolls sideways or in a player, and nothing together with Alt, Ctrl, Shift or Command. One PreviousNext on a page should have them. In right-to-left text the keys turn round with the arrows.",
    },
    {
      id: "many-pages",
      title: "Pages of a list",
      text: "For the numbered pages of a list or a table there is Pagination.",
    },
  ],
  props: [
    { component: "PreviousNext", rows: props, inherits: partsNote },
    { component: "PreviousLink", rows: previousProps },
    { component: "NextLink", rows: nextProps },
  ],
  variants: { axes: { variant: ["card", "plain"], size: ["sm", "md"] } },
  keyboard: [
    { keys: "Tab", action: "Goes to the link before, then to the one after." },
    { keys: "Left arrow", action: "With shortcuts: follows the link before." },
    { keys: "Right arrow", action: "With shortcuts: follows the link after." },
  ],
  accessibility:
    'A nav with a name of its own, and in it one or two links. Each reads "Next: Your first page", and the arrow is hidden. The whole card is the link, at least 44px high. In a narrow box the links stand below each other in the order in which Tab reaches them. With shortcuts each link tells screen readers its key.',
  motion: "The arrow moves by 2px under the pointer. With reduced motion it stays.",
  variables: [
    {
      name: "--glowyx-previous-next-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of a card.",
      part: ["previous-link", "next-link"],
    },
    {
      name: "--glowyx-previous-next-pad",
      default: "1rem",
      description: "The space inside a card.",
      part: ["previous-link", "next-link"],
    },
  ],
} as const satisfies Item;
