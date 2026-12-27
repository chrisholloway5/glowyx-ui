import type {
  MobileNavContentOwnProps,
  MobileNavGroupOwnProps,
  MobileNavLinkOwnProps,
  MobileNavListOwnProps,
  MobileNavProps,
  MobileNavTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const navProps: PropDocs<Omit<MobileNavProps, "children">> = {
  open: { type: "boolean", description: "Whether it is open, when you hold that state yourself." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it is open at first.",
  },
  onOpenChange: {
    type: "(open: boolean, details: MobileNavChangeDetails) => void",
    description:
      'Called when it opens or closes. details.reason says why, such as "link-press", "escape-key", "resize" when the button is no longer shown, or "load-error" when the drawer could not be fetched.',
  },
  path: {
    type: "string | null",
    description:
      "The address of the page people are on. Each link finds out from it whether it is the current one, and the group with that link is open from the start.",
  },
  levels: {
    type: '"accordion" | "drill"',
    default: '"accordion"',
    description:
      "How a group shows its links: accordion unfolds them in place, drill slides them in as a list of their own with a way back.",
  },
  backCloses: {
    type: "boolean",
    default: "false",
    description: "Whether the browser's Back closes it, before it leaves the page.",
  },
};

const triggerProps: PropDocs<MobileNavTriggerOwnProps> = {
  label: { type: "string", default: '"Menu"', description: "Its name, open or closed." },
  showLabel: {
    type: "boolean",
    default: "false",
    description: "Whether the name stands beside the picture.",
  },
  hideFrom: {
    type: '"md" | "lg"',
    description:
      "From which width of the window on it isn't there: md is 48rem, lg 64rem. By default it always is.",
  },
};

const contentProps: PropDocs<MobileNavContentOwnProps> = {
  from: {
    type: '"side" | "top" | "full"',
    default: '"side"',
    description:
      "side is a drawer from the end of the text, full covers the whole screen, and top unrolls below the header it stands in, which has to be positioned.",
  },
  title: {
    type: "ReactNode",
    default: '"Menu"',
    description: "What stands at its top and names it. With from top there is none.",
  },
  closeLabel: {
    type: "string",
    default: '"Close"',
    description: "The name of the close button.",
  },
  header: {
    type: "ReactNode",
    description:
      "What stands in place of the row with the title and the close button, or null for nothing. The title is then for screen readers alone, and a way out is yours to give: a DrawerClose. Not for from top.",
  },
  initialFocus: {
    type: "RefObject<HTMLElement | null>",
    description:
      "What has the focus once it is open. By default the first thing in it. Not for from top.",
  },
  container: {
    type: "HTMLElement | ShadowRoot | RefObject | null",
    description: "Where the drawer goes in the page. By default the end of the body.",
  },
};

const listProps: PropDocs<MobileNavListOwnProps> = {
  label: { type: "string", default: '"Main"', description: "The name of the landmark." },
  overviewLabel: {
    type: "string",
    default: '"Overview"',
    description: "What the link to a group's own page says.",
  },
  backLabel: {
    type: "(title: string) => string",
    default: '(title) => "Back to " + title',
    description: "With levels drill: what a way back says, from the name of the level above.",
  },
};

const groupProps: PropDocs<MobileNavGroupOwnProps> = {
  label: { type: "ReactNode", description: "Required. Its name." },
  value: {
    type: "string",
    description: "What tells it from the other groups. By default an id of its own.",
  },
  href: {
    type: "string",
    description: "The address of its own page, which is then the first link in it.",
  },
  icon: { type: "ReactNode", description: "Stands before the name, hidden from screen readers." },
};

const linkProps: PropDocs<MobileNavLinkOwnProps> = {
  current: {
    type: "boolean",
    description: "Whether it is the current page. It wins over the path.",
  },
  match: {
    type: '"exact" | "prefix"',
    default: '"prefix"',
    description:
      "Which pages it is current on. prefix takes those under its address too: /team on /team/3, never on /teams. exact takes only itself, and is the default outside of a list.",
  },
  icon: { type: "ReactNode", description: "Stands before the text, hidden from screen readers." },
};

export default {
  kind: "component",
  id: "mobile-nav",
  title: "Mobile Nav",
  description: "A website's navigation on a phone: a menu button and a panel with every link.",
  category: "navigation",
  keywords: ["hamburger", "menu", "mobile menu", "burger menu", "offcanvas", "site navigation"],
  imports: [
    "Button",
    "MobileNav",
    "MobileNavContent",
    "MobileNavFooter",
    "MobileNavGroup",
    "MobileNavLink",
    "MobileNavList",
    "MobileNavTrigger",
  ],
  usage:
    '<MobileNav path="/lamps/table">\n  <MobileNavTrigger hideFrom="md" />\n  <MobileNavContent>\n    <MobileNavList>\n      <MobileNavGroup label="Lamps" href="/lamps">\n        <MobileNavLink href="/lamps/table">Table lamps</MobileNavLink>\n      </MobileNavGroup>\n      <MobileNavLink href="/prices">Prices</MobileNavLink>\n    </MobileNavList>\n    <MobileNavFooter>\n      <Button size="lg">Sign in</Button>\n    </MobileNavFooter>\n  </MobileNavContent>\n</MobileNav>',
  examples: ["mobile-nav-basic", "mobile-nav-top", "mobile-nav-drill", "mobile-nav-full"],
  exampleTitles: {
    "mobile-nav-basic": "A drawer with two buttons",
    "mobile-nav-top": "Below the header",
    "mobile-nav-drill": "Three levels that slide",
    "mobile-nav-full": "The whole screen",
  },
  notes: [
    {
      id: "wide",
      title: "On a wide window",
      text: 'Give the trigger `hideFrom="md"` or `"lg"` and show your wide navigation from the same width on. That is done in CSS, so nothing jumps while the page loads. When the window grows past that width, or a phone is turned, an open menu closes and the page scrolls again.',
      code: '<MobileNavTrigger hideFrom="md" />\n<nav className="hidden md:flex">…</nav>',
    },
    {
      id: "links",
      title: "What a link does",
      text: "A link closes the menu once the browser or your router has set off. One to a place on the same page, such as `#prices`, closes it first and then jumps, because a page that is held still can't scroll. A link that opens a new tab leaves the menu open. Call `preventDefault` in `onClick` and it only closes.",
    },
    {
      id: "router-links",
      title: "Your router's link",
      text: "Pass it in `render`, and `href` to the link itself: that is how it finds out whether it is current.",
      code: '<MobileNavLink href="/prices" render={<Link href="/prices" />}>\n  Prices\n</MobileNavLink>',
    },
    {
      id: "below-the-header",
      title: "Below the header",
      text: 'With `from="top"` the panel unrolls under the nearest positioned element, so your header has to be `relative`, `sticky` or `fixed`. It isn\'t a dialog: the page behind can be used and scrolled, and a press or Tab outside closes it.',
    },
    {
      id: "own-header",
      title: "A header of your own",
      text: "`header` takes the place of the row with the title and the close button, for a logo, say. Put a `DrawerClose` into it, or people without a keyboard find no way out. A `MobileNavLink` outside of a `MobileNavList` closes the menu as the others do and has no look of its own.",
      code: '<MobileNavContent\n  from="full"\n  header={\n    <div className="flex items-center justify-between p-4">\n      <MobileNavLink href="/">Lamps & Sons</MobileNavLink>\n      <DrawerClose render={<Button variant="ghost" />}>Close</DrawerClose>\n    </div>\n  }\n>\n  …\n</MobileNavContent>',
    },
    {
      id: "back",
      title: "The browser's Back",
      text: "On a phone many people press Back to leave a menu. `backCloses` lets them: it puts an entry into the history while the menu is open and takes it out again when it closes. Try it with your router first, because some keep a history of their own.",
    },
    {
      id: "late",
      title: "The drawer comes after the page",
      text: "Its script is a file of its own, some 40 kB gzipped. The page doesn't wait for it: it is fetched once the menu button stands there, and not at all where the button is hidden. A press that comes sooner turns the button into a cross and opens the drawer as soon as it is there. If it can't be fetched the menu closes again, `onOpenChange` gets the reason `load-error`, and the next press tries once more. With `from=\"top\"` there is no drawer to fetch. In your own tests wait for the dialog, such as with `findByRole`.",
    },
  ],
  props: [
    { component: "MobileNav", rows: navProps },
    { component: "MobileNavTrigger", rows: triggerProps, inherits: partsNote },
    { component: "MobileNavContent", rows: contentProps },
    { component: "MobileNavList", rows: listProps },
    { component: "MobileNavGroup", rows: groupProps },
    { component: "MobileNavLink", rows: linkProps },
  ],
  size: {
    limit: 5_300,
    why: "Seven parts, three ways to open and two to go deeper, what a link, the browser's Back and a wider window do to it, and a drawer that comes after the page.",
  },
  variants: {
    axes: {
      from: ["side", "top", "full"],
      levels: ["accordion", "drill"],
      showLabel: ["false", "true"],
    },
  },
  keyboard: [
    { keys: "Enter or Space", action: "Opens and closes it, and opens a group." },
    {
      keys: "Tab",
      action:
        "Goes through the links and buttons. In a drawer and on the whole screen it stays inside; from below the header it leads on into the page and closes the panel.",
    },
    { keys: "Enter", action: "Follows a link." },
    { keys: "Escape", action: "Closes it and goes back to the menu button." },
  ],
  accessibility:
    'The trigger is a button with aria-expanded, and its name stays "Menu" while the picture changes to a cross. The drawer and the whole screen are modal dialogs with a title; the panel below a header is a disclosure. In it is a nav with a name and lists. The current page has aria-current="page", and a closed group that holds it is marked too. Rows are at least 48px high. The footer stays in view while the links scroll, with text at 200% as well.',
  motion:
    "The two lines of the button turn into a cross, the panel slides in or unrolls, and groups unfold or slide over 200 ms. The group with the current page is open at once. With reduced motion nothing slides.",
  variables: [
    {
      name: "--glowyx-mobile-nav-width",
      default: "24rem",
      description: "How wide the panel gets at the side. A strip of the page always stays.",
      part: "mobile-nav-content",
    },
  ],
} as const satisfies Item;
