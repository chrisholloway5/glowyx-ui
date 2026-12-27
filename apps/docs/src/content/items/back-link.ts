import type { BackLinkOwnProps, BackLinkProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<BackLinkOwnProps & Pick<BackLinkProps, "children" | "render" | "className">> =
  {
    href: {
      type: "string",
      required: true,
      description: "The page above this one, such as the list that an entry is from.",
    },
    children: {
      type: "ReactNode",
      default: '"Back"',
      description: 'Its words. Say where it leads: "Back to Customers".',
    },
    to: {
      type: '"parent" | "previous"',
      default: '"parent"',
      description:
        "parent leads to the page that href names, with the filters and the place it was left with, if people came from there. previous leads to whichever page of this site they came from, and to href if there is none.",
    },
    match: {
      type: "(earlier: URL) => boolean",
      description:
        "Whether an earlier page is the one to go back to. By default that is the page at the path of href, whatever its query.",
    },
    onNavigate: {
      type: '(way: "history" | "link", event) => void',
      description:
        "Called before it leads away: with history when it goes back to an earlier page, with link when it is followed as any link. event.preventDefault() stops both.",
    },
    variant: {
      type: '"plain" | "button" | "icon"',
      default: '"plain"',
      description:
        "Small quiet text, a button, or a button with the arrow alone. That one has its words in a tooltip.",
    },
    size: {
      type: '"sm" | "md"',
      default: '"md"',
      description: "Letters of 13 or 14px, or a button of 32 or 40px. Under a finger all are 44px.",
    },
    render: renderRow,
    className: classNameRow,
  };

export default {
  kind: "component",
  id: "back-link",
  title: "Back Link",
  description: "A link to the page above that brings back the list as people left it.",
  category: "navigation",
  keywords: ["go back", "return", "previous page", "history", "up link", "detail page"],
  imports: ["BackLink"],
  usage:
    'export function CustomerPage() {\n  return (\n    <main>\n      <BackLink href="/customers">Back to Customers</BackLink>\n      <h1>Ada Brandt</h1>\n    </main>\n  );\n}',
  examples: ["back-link-basic", "back-link-buttons", "back-link-filters", "back-link-previous"],
  exampleTitles: {
    "back-link-buttons": "As a button, or the arrow alone",
    "back-link-filters": "Which way it goes",
    "back-link-previous": "To wherever people came from",
  },
  notes: [
    {
      id: "two-ways",
      title: "Back in the history, or on to a page",
      text: "A plain link to a list loses its filters, its page and how far one had scrolled. `history.back()` takes people who came from a search engine out of your site again. This link looks at the page they came from: if that is the one `href` names, it goes back to it, else it is followed as any link.",
    },
    {
      id: "past-this-page",
      title: "Tabs and places on the page",
      text: "Earlier entries of this very page don't count, such as another tab in its query or a jump to a heading. If another page lies between, the link is followed.",
    },
    {
      id: "by-query",
      title: "Pages told apart by their query",
      text: "If all pages have the same path, say with `match` which one is above this one.",
      code: '<BackLink href="/?list=customers" match={({ searchParams }) => searchParams.has("list")}>\n  Back to Customers\n</BackLink>',
    },
    {
      id: "browsers",
      title: "In which browsers",
      text: "It learns where people came from through the browser's Navigation API. A browser without it follows the link: the right page, without the filters. So does a page without a script.",
    },
    {
      id: "router-links",
      title: "Your router's link",
      text: "Pass it in `render`, with the address on both.",
      code: '<BackLink href="/customers" render={<Link href="/customers" />}>\n  Back to Customers\n</BackLink>',
    },
  ],
  props: [
    {
      component: "BackLink",
      rows,
      inherits: {
        text: "Also takes the props of an a element. See",
        label: "MDN",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["plain", "button", "icon"],
      size: ["sm", "md"],
    },
  },
  keyboard: [{ keys: "Enter", action: "Leads back, as a click does." }],
  accessibility:
    "It is a link, since it goes to a page, and its words say to which one. Put it before the page's h1. The arrow is hidden from screen readers and turns round where people read from right to left. The arrow alone has the same words as its name and in a tooltip. A middle click, a click with Ctrl or Command and the browser's own menu work as on any link.",
  motion: "The arrow moves 2px under the pointer. With reduced motion it is there at once.",
} as const satisfies Item;
