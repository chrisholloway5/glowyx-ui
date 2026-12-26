import type {
  NavbarBrandOwnProps,
  NavbarContentOwnProps,
  NavbarLinkOwnProps,
  NavbarOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const barProps: PropDocs<NavbarOwnProps> = {
  path: {
    type: "string | null",
    description:
      "The address of the page people are on. Each NavbarLink finds out from it whether it is the current one. Of several that fit, the one with the longest address wins.",
  },
  position: {
    type: '"static" | "sticky"',
    default: '"sticky"',
    description: "sticky stays at the top of the window, static scrolls away with the page.",
  },
  hideOnScroll: {
    type: "boolean",
    default: "false",
    description:
      "Lets it leave while people scroll down. It comes back when they turn round, when the keyboard's focus gets to it, and stays while a menu in it is open.",
  },
  variant: {
    type: '"plain" | "line" | "floating" | "clear"',
    default: '"plain"',
    description:
      "plain gets a line below once the page has scrolled, line always has it. floating is a rounded bar with room around it. clear lies over the top of the page and is see-through until it scrolls.",
  },
  height: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The least height: 3rem, 3.5rem or 4rem. It grows with what is in it.",
  },
  width: {
    type: '"prose" | "sm" | "md" | "lg" | "xl" | "full"',
    default: '"lg"',
    description: "How wide its content gets, as Container has it. lg is 72rem.",
  },
  tone: {
    type: '"auto" | "light" | "dark"',
    default: '"auto"',
    description:
      "The text and buttons of a clear one while it is see-through: light for a dark picture, dark for a light one, auto as on the rest of the page.",
  },
  target: {
    type: "RefObject<HTMLElement | null>",
    description: "The element that scrolls, when it isn't the page.",
  },
};

const brandProps: PropDocs<NavbarBrandOwnProps> = {
  href: { type: "string", default: '"/"', description: "Where it leads." },
  name: {
    type: "string",
    description: "The name for screen readers, for a logo without words.",
  },
  homeLabel: {
    type: "string | null",
    default: '"Home"',
    description: "What screen readers hear after the name. null leaves it out.",
  },
};

const contentProps: PropDocs<NavbarContentOwnProps> = {
  label: {
    type: "string",
    description:
      "The name of the navigation. With it, it is a landmark with a list, for NavbarLinks. Without it, it is a plain place, such as for a search field.",
  },
  align: {
    type: '"start" | "center" | "end"',
    default: '"start"',
    description: "Where it stands. center is the middle of the bar.",
  },
  showFrom: {
    type: '"md" | "lg"',
    description:
      "From which width of the window on it is there: md is 48rem, lg 64rem. By default always.",
  },
};

const linkProps: PropDocs<NavbarLinkOwnProps> = {
  current: {
    type: "boolean",
    description: "Whether it is the current one. It wins over the bar's path.",
  },
  match: {
    type: '"exact" | "prefix"',
    default: '"prefix"',
    description:
      "Which pages it is current on. prefix takes those under its address too, exact takes only itself. A link to / is always exact.",
  },
};

export default {
  kind: "component",
  id: "navbar",
  title: "Navbar",
  description: "The bar on top of a website or app: brand, links, search and actions.",
  category: "navigation",
  keywords: [
    "header",
    "navigation menu",
    "navigation bar",
    "top bar",
    "sticky header",
    "transparent header",
    "app bar",
    "site header",
  ],
  imports: ["Button", "Navbar", "NavbarActions", "NavbarBrand", "NavbarContent", "NavbarLink"],
  usage:
    'export function Header({ path }: { path: string }) {\n  return (\n    <Navbar path={path}>\n      <NavbarBrand>Harbour Books</NavbarBrand>\n      <NavbarContent label="Main" align="center" showFrom="md">\n        <NavbarLink href="/shop">Shop</NavbarLink>\n        <NavbarLink href="/events">Events</NavbarLink>\n      </NavbarContent>\n      <NavbarActions>\n        <Button size="sm">Basket</Button>\n      </NavbarActions>\n    </Navbar>\n  );\n}',
  examples: [
    "navbar-website",
    "navbar-app",
    "navbar-documentation",
    "navbar-over-a-hero",
    "navbar-floating",
  ],
  exampleTitles: {
    "navbar-website": "A website, with a menu on phones",
    "navbar-app": "An app, with search and the account",
    "navbar-documentation": "Documentation, with a version",
    "navbar-over-a-hero": "See-through until the page scrolls",
    "navbar-floating": "Floating, and away while people read",
  },
  notes: [
    {
      id: "the-middle",
      title: "The middle is the middle of the bar",
      text: 'With `align="center"` the links stand in the middle of the bar, and stay there when a name at the end gets longer. Where the brand or the actions would touch them, they move over, and then go on in a second line. For this the brand and `NavbarActions` share the room beside them, so put everything else into one of the two: a second `NavbarContent` would take a part of its own.',
    },
    {
      id: "phones",
      title: "On a phone",
      text: 'Five links don\'t fit beside a brand. Hide them below a width with `showFrom="md"`, and put a Mobile Nav with `<MobileNavTrigger hideFrom="md" />` into `NavbarActions`. Both go by CSS, so a phone never shows the links first. Its `from="top"` unrolls below the bar.',
    },
    {
      id: "over-a-picture",
      title: "Over a picture",
      text: 'A `clear` bar takes no room, so the first section of the page begins at the top of the window: give that section enough padding above its text. `tone` says which text the picture needs. `tone="light"` puts all that is in the bar into dark mode until the page scrolls, buttons too. With `position="static"` it lies in the nearest box that is `relative`.',
      code: '<Navbar variant="clear" tone="light">…</Navbar>\n<section className="bg-[url(/harbour.jpg)] pt-28 text-white">…</section>',
    },
    {
      id: "what-stays-clear",
      title: "What stays clear of it",
      text: "While it is sticky it tells the page its real height in the variable `--glowyx-inset-top`, and what is jumped to or gets the focus stops below it. Sidebar, Sticky Bar and Table of Contents start below it by themselves. Put it straight into the element that is as tall as the page: something sticky never leaves its parent.",
    },
    {
      id: "router-links",
      title: "Your router's link",
      text: "Pass it in `render`, and `href` to NavbarLink itself.",
      code: '<NavbarLink href="/shop" render={<Link href="/shop" />}>\n  Shop\n</NavbarLink>',
    },
    {
      id: "in-an-app",
      title: "In an app with a sidebar",
      text: "App Shell has a header of its own, with the button for the sidebar. Take that one there, and the Navbar for websites and for apps without a sidebar.",
    },
  ],
  props: [
    { component: "Navbar", rows: barProps, inherits: partsNote },
    { component: "NavbarBrand", rows: brandProps },
    { component: "NavbarContent", rows: contentProps },
    { component: "NavbarLink", rows: linkProps },
  ],
  // Sticky and static look the same until the page scrolls, so position isn't an axis.
  variants: {
    axes: {
      variant: ["plain", "line", "floating", "clear"],
      height: ["sm", "md", "lg"],
      tone: ["auto", "light", "dark"],
    },
    except: [
      {
        when: { variant: ["plain", "line", "floating"], tone: ["light", "dark"] },
        why: "Only a clear bar lies on a picture and has a tone.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the brand, the links and the actions, one by one." },
    { keys: "Enter", action: "Follows a link." },
  ],
  accessibility:
    'A header, which is the page\'s banner when it stands directly in the page. NavbarContent with a label is a nav with a list of links, the current one with aria-current="page" and a line below it. The brand says its name and "Home". A bar that has left comes back when the focus gets to it, and never lies on what has the focus in the page. Where people ask for less transparency it is solid, and in forced colours too.',
  motion:
    "It leaves and comes back in 200 ms, and the line below the current link glides to the new one. With reduced motion both happen at once.",
  variables: [
    {
      name: "--glowyx-navbar-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.5)",
      description: "The corner of a bar that floats.",
    },
    {
      name: "--glowyx-navbar-width",
      default: "--theme(--container-4xl)",
      description: "How wide a bar that floats gets.",
    },
  ],
} as const satisfies Item;
