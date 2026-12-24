import type { BannerCloseOwnProps, BannerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf, partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const bannerProps: PropDocs<BannerOwnProps> = {
  tone: {
    type: '"default" | "brand" | "info" | "success" | "warning" | "error"',
    default: '"brand"',
    description:
      "What it is about, which sets the colour. The last four bring an icon of their own.",
  },
  variant: {
    type: '"solid" | "soft" | "outline"',
    default: '"solid"',
    description: "How much it stands out: filled, tinted, or only a line at its edge.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "How high it is with one line of text: 40 or 48px.",
  },
  position: {
    type: '"static" | "sticky" | "top" | "bottom"',
    default: '"static"',
    description:
      "static scrolls away with the page, sticky stays at the top once it gets there. top and bottom are fixed to that edge of the window, over the page.",
  },
  align: {
    type: '"start" | "center" | "between"',
    default: '"between"',
    description:
      "Where the text and the actions stand: together at the start, together in the middle, or at both ends. Below 40rem of width the actions go under the text.",
  },
  rememberAs: {
    type: "string",
    description: "Once it is closed it stays closed at the next visits, under this name.",
  },
  version: {
    type: "string | number",
    description: "Another one than when it was closed shows it again. For a text that has changed.",
  },
  store: {
    type: '"local" | "session" | "cookie" | RememberedStore',
    default: '"local"',
    description:
      "Where that is remembered: for good, until the tab is closed, where a server can read it, or in a store of your own, as in useRemembered.",
  },
  open: {
    type: "boolean",
    description: "Whether it shows. Use with onOpenChange to hold that state yourself.",
  },
  defaultOpen: {
    type: "boolean",
    default: "true",
    description:
      "Whether it shows at first. With rememberAs, pass what your server has read from the cookie.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when the close button is pressed. details.cancel() keeps it open.",
  },
  icon: {
    type: "ReactNode",
    description: "The icon before the text, in place of the tone's own. Pass null to show none.",
  },
  label: {
    type: "string",
    default: '"Announcement"',
    description: "Its name in a screen reader's list of regions. Give two banners two names.",
  },
  toneLabel: {
    type: "string | null",
    default: '"Warning:" or "Error:"',
    description:
      "The word a screen reader reads before the text, since the colour says nothing to it. The other tones have none until you give them one. Pass null when the text says it already.",
  },
  target: {
    type: "RefObject<HTMLElement | null>",
    description:
      "The element that scrolls, when it isn't the page. For a banner that isn't static.",
  },
};

const closeProps: PropDocs<BannerCloseOwnProps> = {
  label: { type: "string", default: '"Dismiss"', description: "Its name for a screen reader." },
};

export default {
  kind: "component",
  id: "banner",
  title: "Banner",
  description: "A message for the whole app or page, across its full width.",
  category: "feedback",
  keywords: ["announcement bar", "notification bar", "top bar", "system message", "maintenance"],
  imports: ["Banner", "BannerClose", "BannerContent"],
  usage:
    'export function Maintenance() {\n  return (\n    <Banner rememberAs="maintenance" label="Maintenance">\n      <BannerContent>Tonight from 22:00 you can read but not write.</BannerContent>\n      <BannerClose />\n    </Banner>\n  );\n}',
  examples: [
    "banner-basic",
    "banner-remembered",
    "banner-new-version",
    "banner-trial",
    "banner-sticky",
    "banner-viewing-as",
  ],
  exampleTitles: {
    "banner-basic": "Maintenance tonight",
    "banner-remembered": "Closed until there is something new",
    "banner-new-version": "One that comes later",
    "banner-trial": "Days left, and a link",
    "banner-viewing-as": "One that can't be closed",
  },
  notes: [
    {
      id: "one-at-a-time",
      title: "One at a time",
      text: "Put it first in the page, before the header and `main`. Two banners stand under each other in the order written, and push down what people came for: show the most important one only. For something that concerns one part of the page use Callout or Alert.",
    },
    {
      id: "no-flash",
      title: "Remembered without a flash",
      text: "Only the browser knows what is in its storage. So with `rememberAs` the server sends no banner, and it comes a moment later to those who haven't closed it. To have it in the first paint, store the answer in a cookie, read that on your server, and pass it as `defaultOpen`:",
      code: 'const closed = readRemembered(cookieHeader, "maintenance") === true;\n\n<Banner rememberAs="maintenance" store="cookie" defaultOpen={!closed}>\n  …\n</Banner>;',
    },
    {
      id: "static-pages",
      title: "On a static page",
      text: "Without a server, `rememberedScript` in the head puts an attribute on `<html>` before the first paint. Pass `defaultOpen`, and hide the banner by that attribute:",
      code: '<Banner\n  rememberAs="maintenance"\n  defaultOpen\n  className="[[data-remembered-maintenance=true]_&]:hidden"\n>\n  …\n</Banner>',
    },
    {
      id: "comes-later",
      title: "One that comes later",
      text: "Keep the Banner in the page and set `open` when something happens. A screen reader then reads its text once. One that you add to the page together with its text isn't read out.",
    },
    {
      id: "fixed",
      title: "Room for a fixed banner",
      text: "A banner that is fixed lies over the page, and on a phone held sideways it takes a fifth of the screen. Prefer `static` or `sticky`. Otherwise leave its height free in the page. Sidebars, toolbars and floating buttons of the library make room by themselves, and what gets the focus scrolls clear of it.",
      code: '<body className="pt-[var(--glowyx-inset-top,0px)] pb-[var(--glowyx-inset-bottom,0px)]" />',
    },
    {
      id: "buttons",
      title: "Buttons on a solid banner",
      text: "Outline, ghost and link Buttons take the banner's text colour. The default variant has the same fill as a solid `brand` banner: use `secondary` or `outline` there. Plain links are underlined.",
    },
  ],
  props: [
    { component: "Banner", rows: bannerProps, inherits: partsNote },
    {
      component: "BannerClose",
      rows: closeProps,
      inherits: everyPropOf("button", "Base UI Button"),
    },
  ],
  size: {
    limit: 3_200,
    why: "Four positions, folding away, handing on the focus, and what is remembered between visits.",
  },
  variants: {
    axes: {
      variant: ["solid", "soft", "outline"],
      tone: ["default", "brand", "info", "success", "warning", "error"],
      size: ["sm", "md"],
      align: ["start", "center", "between"],
    },
  },
  keyboard: [
    {
      keys: "Enter or Space",
      action: "On the close button, closes it. The focus goes to the next control in the page.",
    },
  ],
  accessibility:
    "A region with a name, which people can jump to. It is never announced as a page loads. One that comes later, by open, is read out once, politely. The icon is decorative, and toneLabel puts its meaning into words. The close button is 32px and comes after the actions. Text is never cut off: it takes as many lines as it needs.",
  motion:
    "On closing, its height folds away in 150 ms, so that the page doesn't jump. One that was closed at an earlier visit is never drawn. With reduced motion it goes at once.",
} as const satisfies Item;
