import type {
  MegaMenuColumnOwnProps,
  MegaMenuFeatureOwnProps,
  MegaMenuHeadingOwnProps,
  MegaMenuLinkOwnProps,
  MegaMenuPanelOwnProps,
  MegaMenuTabsItem,
  MegaMenuTabsOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const panelProps: PropDocs<MegaMenuPanelOwnProps> = {
  width: {
    type: '"content" | "bar" | "screen"',
    default: '"content"',
    description:
      "content is as wide as its columns and stands under its trigger, bar as wide as the header around the menu, and screen goes from one edge of the window to the other.",
  },
  columns: {
    type: "1 | 2 | 3 | 4 | 5",
    default: "3",
    description:
      "How many columns stand beside each other. It goes by the panel's own width: where one would get narrower than 11rem there are fewer.",
  },
  contentWidth: {
    type: '"prose" | "sm" | "md" | "lg" | "xl" | "full"',
    default: '"lg"',
    description:
      "How wide the columns get in a panel across the window, as Container has it. Give it the width of your Navbar, and the links stand below the logo.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "2",
    description: "The level of the headings in the panel.",
  },
};

const span = (what: string) =>
  ({
    type: "1 | 2 | 3",
    default: "1",
    description: `How many columns wide it is, as long as there is room. ${what}`.trim(),
  }) as const;

const columnProps: PropDocs<MegaMenuColumnOwnProps> = {
  heading: {
    type: "ReactNode",
    description: "What its links have in common. Without links there is no heading either.",
  },
  span: span("Its links then stand in as many columns, read from the top down."),
};

const headingProps: PropDocs<MegaMenuHeadingOwnProps> = {
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "that of the panel",
    description: "Its level.",
  },
};

const linkProps: PropDocs<MegaMenuLinkOwnProps> = {
  badge: {
    type: "ReactNode",
    description: 'What stands after the name in a Badge, such as "New". It is part of the name.',
  },
  external: {
    type: "boolean",
    default: "false",
    description:
      "For a page of another site. It opens in a new tab, and an arrow and words for screen readers say so.",
  },
  newTabLabel: {
    type: "string",
    default: '"opens in a new tab"',
    description: "Those words.",
  },
};

const featureProps: PropDocs<MegaMenuFeatureOwnProps> = {
  image: {
    type: "ReactNode",
    description:
      'A picture above the text, for the eye only. It fills a place of 16 to 9 or higher, and is cut to it. Give it loading="lazy".',
  },
  span: span(""),
};

const tabsProps: PropDocs<MegaMenuTabsOwnProps> = {
  items: {
    type: "MegaMenuTabsItem[]",
    required: true,
    description: "The sections, from the top down. One without content isn't there.",
  },
  value: {
    type: "string",
    description: "The value of the section that is open. Use with onValueChange to control it.",
  },
  defaultValue: {
    type: "string",
    default: "the first one",
    description: "The value of the section that is open at first.",
  },
  onValueChange: {
    type: "(value: string) => void",
    description: "Called when another section opens.",
  },
};

const tabsItem: PropDocs<MegaMenuTabsItem> = {
  value: { type: "string", required: true, description: "Its name for value and defaultValue." },
  label: { type: "ReactNode", required: true, description: "What its button says." },
  content: {
    type: "ReactNode",
    required: true,
    description: "What it shows: MegaMenuColumns, and a MegaMenuFeature if you like.",
  },
};

const panelLink = {
  text: "Also takes the props of NavigationMenuPanelLink, such as href, title, description and render. See",
  label: "Navigation Menu",
  href: "/docs/components/navigation-menu/",
};

export default {
  kind: "component",
  id: "mega-menu",
  title: "Mega Menu",
  description: "Wide panels for a Navigation Menu: columns of links, a picture, a last row.",
  category: "navigation",
  keywords: [
    "wide dropdown",
    "shop categories",
    "department menu",
    "full width menu",
    "website header",
    "link columns",
  ],
  imports: [
    "MegaMenuColumn",
    "MegaMenuLink",
    "MegaMenuPanel",
    "NavigationMenu",
    "NavigationMenuItem",
    "NavigationMenuList",
    "NavigationMenuTrigger",
  ],
  usage:
    'export function MainMenu() {\n  return (\n    <NavigationMenu label="Main">\n      <NavigationMenuList>\n        <NavigationMenuItem>\n          <NavigationMenuTrigger>Borrow</NavigationMenuTrigger>\n          <MegaMenuPanel columns={2}>\n            <MegaMenuColumn heading="Read">\n              <MegaMenuLink href="/read/novels" title="Novels" />\n              <MegaMenuLink href="/read/large-print" title="Large print" />\n            </MegaMenuColumn>\n            <MegaMenuColumn heading="Watch and listen">\n              <MegaMenuLink href="/watch/films" title="Films" />\n              <MegaMenuLink href="/watch/audiobooks" title="Audiobooks" />\n            </MegaMenuColumn>\n          </MegaMenuPanel>\n        </NavigationMenuItem>\n      </NavigationMenuList>\n    </NavigationMenu>\n  );\n}',
  examples: ["mega-menu-columns", "mega-menu-feature", "mega-menu-shop", "mega-menu-full-width"],
  exampleTitles: {
    "mega-menu-feature": "With a picture and a last row",
    "mega-menu-shop": "Sections at the side",
    "mega-menu-full-width": "As wide as the window, or as the bar",
  },
  notes: [
    {
      id: "in-a-menu",
      title: "Where it goes",
      text: "MegaMenuPanel takes the place of a `NavigationMenuContent` in a NavigationMenuItem. The menu does the rest: opening and closing, the keys, the current page, and what has no room.",
    },
    {
      id: "the-bar",
      title: "Which bar it goes by",
      text: "With `bar` and `screen` the panel stands below the header around the menu. `bar` is as wide as the row of a Navbar, or as your own `header`, and keeps 16px clear of the window's edges.",
    },
    {
      id: "two-lists",
      title: "Two lists in a column",
      text: "Put a MegaMenuHeading between the links: a new list begins with it.",
      code: '<MegaMenuColumn heading="Read">\n  <MegaMenuLink href="/novels" title="Novels" />\n  <MegaMenuHeading>Listen</MegaMenuHeading>\n  <MegaMenuLink href="/audiobooks" title="Audiobooks" />\n</MegaMenuColumn>',
    },
    {
      id: "pictures",
      title: "Pictures",
      text: 'Closed panels are part of the page, so that search engines find their links. A picture with `loading="lazy"` is still fetched only when its panel opens first. Its place is kept until it is there.',
    },
    {
      id: "phones",
      title: "On a phone",
      text: "Show a Mobile Nav in place of the menu, from the same data. Where the menu has too little room for its words, a panel goes under More: all links stand there below each other, without pictures.",
    },
  ],
  props: [
    {
      component: "MegaMenuPanel",
      rows: panelProps,
      inherits: {
        text: "Also takes the props of a div. For what the menu does, see",
        label: "Navigation Menu",
        href: "/docs/components/navigation-menu/",
      },
    },
    { component: "MegaMenuColumn", rows: columnProps },
    { component: "MegaMenuHeading", rows: headingProps },
    { component: "MegaMenuLink", rows: linkProps, inherits: panelLink },
    { component: "MegaMenuFeature", rows: featureProps, inherits: panelLink },
    { component: "MegaMenuTabs", rows: tabsProps },
    { component: "MegaMenuTabsItem", rows: tabsItem },
  ],
  picture: { example: "mega-menu-feature", press: "Courses", window: 1000 },
  // All of it shows only while a panel is open.
  variants: null,
  keyboard: [
    { keys: "Tab", action: "Goes down one column, then the next, and on along the bar." },
    { keys: "Arrow keys", action: "Move from link to link, and from section to section." },
    { keys: "Enter or Space on a section", action: "Opens it. Tab then goes to its links." },
    { keys: "Escape", action: "Closes the panel and goes back to its trigger." },
  ],
  accessibility:
    "Each heading is a real one and names the list after it, so people can go from list to list. The sections of MegaMenuTabs are buttons that say whether they are open (aria-expanded), not tabs, and their links follow right after them. A section opens on hover only once the mouse rests on it, so the straight way to its links stays free; where the links stand below, only a press opens one. A picture is hidden from screen readers, as the text beside it names the link. Nothing is a menu to them.",
  motion:
    "The panel glides and changes its size as in Navigation Menu, when a section opens too. With reduced motion it is there at once.",
  size: {
    limit: 3_700,
    why: "Seven parts, with sections that let the mouse pass, keep the focus and become a list in a narrow panel.",
  },
} as const satisfies Item;
