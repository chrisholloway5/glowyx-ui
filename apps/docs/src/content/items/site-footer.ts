import type {
  SiteFooterGroupOwnProps,
  SiteFooterLinkOwnProps,
  SiteFooterMainOwnProps,
  SiteFooterOwnProps,
  SiteFooterSocialOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<SiteFooterOwnProps> = {
  width: {
    type: '"prose" | "sm" | "md" | "lg" | "xl" | "full"',
    default: '"lg"',
    description: "The most room its content takes, as Container has it.",
  },
  variant: {
    type: '"plain" | "line" | "muted"',
    default: '"plain"',
    description: "plain has no look, line a hairline at the top, muted a quiet fill.",
  },
  glow: {
    type: "boolean",
    default: "false",
    description:
      "Lets a wide, faint light rise from its lower edge in dark mode. Light mode has none.",
  },
  path: {
    type: "string | null",
    description:
      "The address of the page people are on. The link with exactly that address says that it is the current one.",
  },
};

const mainProps: PropDocs<SiteFooterMainOwnProps> = {
  brand: {
    type: "ReactNode",
    description:
      "What stands beside the groups, and above them when room is short: a SiteFooterBrand.",
  },
  brandSpan: {
    type: "1 | 2 | 3",
    default: "2",
    description: "How many groups wide the brand is while it stands beside them.",
  },
  label: {
    type: "string",
    default: '"Footer"',
    description: "The name of the landmark with all links in it.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "2",
    description: "The level of the groups' headings.",
  },
  phone: {
    type: '"open" | "fold"',
    default: '"open"',
    description:
      "What the groups do on a screen below 40rem. open shows all links, two groups side by side. fold shows only the headings, each a button that opens its links.",
  },
};

const groupProps: PropDocs<SiteFooterGroupOwnProps> = {
  heading: {
    type: "string",
    description: 'Required. What its links have in common, such as "Product".',
  },
};

const linkProps: PropDocs<SiteFooterLinkOwnProps> = {
  badge: { type: "ReactNode", description: 'A word or two after the link, such as "Hiring".' },
};

const socialProps: PropDocs<SiteFooterSocialOwnProps> = {
  label: {
    type: "string",
    description: 'Required. Where it leads, such as "Our photos". It isn\'t shown.',
  },
};

export default {
  kind: "component",
  id: "site-footer",
  title: "Site Footer",
  description: "The end of a website: groups of links, brand, small print and settings.",
  category: "navigation",
  keywords: ["footer", "sitemap", "footer links", "copyright", "social links", "contentinfo"],
  imports: ["SiteFooter", "SiteFooterBar", "SiteFooterGroup", "SiteFooterLink", "SiteFooterMain"],
  usage:
    '<SiteFooter variant="line">\n  <SiteFooterMain>\n    <SiteFooterGroup heading="Product">\n      <SiteFooterLink href="/features">Features</SiteFooterLink>\n      <SiteFooterLink href="/prices">Prices</SiteFooterLink>\n    </SiteFooterGroup>\n  </SiteFooterMain>\n  <SiteFooterBar>\n    <p>© 2026 Tidepool</p>\n    <SiteFooterLink href="/privacy">Privacy</SiteFooterLink>\n  </SiteFooterBar>\n</SiteFooter>',
  examples: [
    "site-footer-basic",
    "site-footer-small",
    "site-footer-folding",
    "site-footer-documentation",
  ],
  exampleTitles: {
    "site-footer-small": "One row",
    "site-footer-folding": "Groups that fold on a phone",
    "site-footer-documentation": "For documentation",
  },
  notes: [
    {
      id: "short-pages",
      title: "On a short page",
      text: "It stands at the bottom of the window when the page is a column at least as tall as the window, and `main` takes the room that is left. App Shell does this for you.",
      code: '<body className="flex min-h-dvh flex-col">\n  <main className="flex-1">…</main>\n  <SiteFooter>…</SiteFooter>\n</body>',
    },
    {
      id: "folding",
      title: "Groups that fold",
      text: "The server sends them open, and they fold when the page has its script. So search engines find every link, and people without a script can use them. From 40rem on, and on paper, all are open and their headings are plain text.",
    },
    {
      id: "year",
      title: "The year",
      text: "Write it as text, or work it out once when you build the site. Worked out in the page, a server and a browser on New Year's Eve may not agree.",
    },
    {
      id: "icons",
      title: "Icons of other companies",
      text: "They are trademarks, so the library has none. Put the one you may use into `SiteFooterSocial`, as an `svg` or an `img` with an empty `alt`.",
    },
    {
      id: "links",
      title: "Links",
      text: "`SiteFooterLink` takes the props of Link: `external` marks one to another site with an arrow, and `render` brings your router's link. In a group it is an item of the list, elsewhere a plain link.",
    },
  ],
  props: [
    { component: "SiteFooter", rows: props, inherits: partsNote },
    { component: "SiteFooterMain", rows: mainProps },
    { component: "SiteFooterGroup", rows: groupProps },
    { component: "SiteFooterLink", rows: linkProps },
    { component: "SiteFooterSocial", rows: socialProps },
  ],
  variants: {
    axes: { variant: ["plain", "line", "muted"], phone: ["open", "fold"], glow: ["off", "on"] },
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Goes through the links, and on a phone through the headings that fold.",
    },
    { keys: "Enter, Space", action: "On such a heading: opens or closes its links." },
  ],
  accessibility:
    "A footer, which is the page's contentinfo when it stands outside of main. All groups are in one nav, so the list of landmarks stays short, and each list of links is named by its heading. A heading that folds is a button that says whether it is open. Links are 28px high, and 40px under a finger. The current page has aria-current.",
  motion: "Only the arrow of a heading that folds turns. With reduced motion it does so at once.",
} as const satisfies Item;
