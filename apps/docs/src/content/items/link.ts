import type { LinkOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const linkProps: PropDocs<LinkOwnProps> = {
  variant: {
    type: '"underline" | "quiet" | "plain"',
    default: '"underline"',
    description:
      "underline is always underlined. quiet is underlined under the pointer and with focus. plain looks like the text around it, for a heading or a card that is one link.",
  },
  tone: {
    type: '"primary" | "default" | "muted" | "error"',
    default: '"primary"',
    description: "The colour. A plain link without a tone takes the colour around it.",
  },
  external: {
    type: 'boolean | "auto"',
    default: "false",
    description:
      'Marks a link to another site with an arrow. "auto" does so when the address has a host that isn\'t in ownHosts.',
  },
  ownHosts: {
    type: "readonly string[]",
    description:
      'The hosts that are yours, for external="auto", such as ["example.com", "docs.example.com"].',
  },
  newTab: {
    type: "boolean",
    default: 'target === "_blank"',
    description:
      'Opens the link in a new tab, with the arrow, rel="noopener" and words for screen readers.',
  },
  newTabLabel: {
    type: "string",
    default: '"opens in a new tab"',
    description: "Those words. They follow the link's own, in brackets.",
  },
  icon: {
    type: "ReactNode",
    description:
      "What stands after the words instead of the arrow, on any link. null leaves the arrow out. Screen readers skip it.",
  },
  standalone: {
    type: "boolean",
    default: "false",
    description:
      "For a link that isn't among other words: at least 24px high, so that a finger finds it.",
  },
  visited: {
    type: "boolean",
    default: "false",
    description: "Shows links that the reader has been to in another colour.",
  },
};

export default {
  kind: "component",
  id: "link",
  title: "Link",
  description: "A text link with clear looks for reading, menus and pages outside.",
  category: "typography",
  keywords: ["anchor", "hyperlink", "external link", "new tab", "underline", "router link"],
  imports: ["Link"],
  usage:
    'export function Consent() {\n  return (\n    <p>\n      By signing up you agree to our <Link href="/terms">terms</Link>.\n    </p>\n  );\n}',
  examples: ["link-in-a-sentence", "link-outside", "link-list", "link-in-headings"],
  exampleTitles: {
    "link-in-a-sentence": "In a sentence",
    "link-outside": "To other sites",
    "link-list": "A list of links",
    "link-in-headings": "Headings that are links",
  },
  notes: [
    {
      id: "which-variant",
      title: "Which variant",
      text: "Among other words, stay with `underline`. Without the line only the colour says that it is a link, and not everybody can tell the two colours apart. `quiet` and `plain` are for places where all is links, or where the place itself says so: a footer, a menu, a heading in a list of articles.",
    },
    {
      id: "router",
      title: "With your router",
      text: 'Pass your router\'s link in `render`. It keeps its own click, so pages change without loading anew. This is Next.js; with React Router it is `<RouterLink to="/settings" />`.',
      code: 'import NextLink from "next/link";\n\n<Link render={<NextLink href="/settings" />}>Settings</Link>',
    },
    {
      id: "actions",
      title: "Something to do is a button",
      text: 'A link leads somewhere. For something to do, such as opening a dialog, take a Button with `variant="link"`: it looks the same, and answers to the Space key too. A link with `href="#"` throws the reader to the top of the page, and in development it says so in the console.',
      code: '<Button variant="link" onClick={openHelp}>\n  Show the shortcuts\n</Button>',
    },
    {
      id: "no-address",
      title: "Without an address",
      text: "Leave out `href` for a page that isn't there yet. The words stay, and nobody can follow them or reach them with Tab. The same happens to an address that begins with `javascript:`, in `href` or in your router's link, so that one which somebody typed can't run in your page. Check such addresses on your server as well.",
      code: "<Link>Handbook (in June)</Link>",
    },
    {
      id: "current-page",
      title: "The page people are on",
      text: 'Keep its address and add `aria-current="page"`. A screen reader then says that it is the current page, and it can still be opened again or copied.',
      code: '<Link href="/billing" aria-current="page">\n  Billing\n</Link>',
    },
    {
      id: "auto",
      title: "Which links lead outside",
      text: "With `external=\"auto\"` the arrow stands after every address that has a host, such as `https://example.org`, and never after one like `/terms`. Name your own hosts in `ownHosts`, each with its subdomain. Link doesn't ask the browser for the page's host: a server doesn't know it, and the arrow would come and go while the page loads.",
      code: '<Link href={address} external="auto" ownHosts={["example.com", "docs.example.com"]}>\n  {title}\n</Link>',
    },
  ],
  props: [
    {
      component: "Link",
      rows: linkProps,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any attribute of a link, such as href. More on render in",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["underline", "quiet", "plain"],
      tone: ["primary", "default", "muted", "error"],
      state: ["default", "external", "disabled"],
    },
    except: [
      {
        when: { state: ["disabled"], variant: ["quiet", "plain"] },
        why: "Without an address no variant has a line.",
      },
      {
        when: { state: ["disabled"], tone: ["default", "muted", "error"] },
        why: "Without an address every tone is the muted one.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the next link. One without an address is skipped." },
    { keys: "Enter", action: "Follows the link." },
  ],
  accessibility:
    'Renders a native a. The focus is an outline that goes round both parts of a link over two lines. A new tab is announced: "Guide (opens in a new tab)", also when the link has an aria-label. The arrow is for the eye only. Without an address it is a link that is disabled, which a screen reader says. A link that holds only a picture is named by the picture\'s alt.',
  motion: "Only the colour of the line fades, and not when reduced motion is on.",
  variables: [
    {
      name: "--glowyx-link-line",
      default: "1px",
      description: "How thick the line under the words is. Under the pointer it is 1px thicker.",
    },
    {
      name: "--glowyx-link-offset",
      default: "0.2em",
      description: "How far the line stands below the words.",
    },
  ],
} as const satisfies Item;
