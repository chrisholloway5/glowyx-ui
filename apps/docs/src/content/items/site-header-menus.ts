import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-header-menus",
  category: "website-templates",
  family: "site-headers",
  title: "Site Header with Menus",
  description: "Links that open small panels of pages, each with an icon and a line of text.",
  keywords: ["header", "navbar", "navigation", "dropdown", "mega menu", "menu bar"],
  picture: { press: "Product" },
  makeItYours: [
    {
      text: "The entries stand in `site-header-menus-data.tsx`. One with `pages` opens a panel, one with an `href` is a link, and none is both: the page about a whole group is the link at the panel's foot, `all`.",
    },
    {
      text: "Below 768 px a sheet has all entries, with the two buttons at its foot. On a wider page an entry without room goes under a last word, More.",
    },
    {
      text: "To mark the page people are on, pass its address as `path`. The word whose panel holds that page is marked too.",
      code: '<SiteHeaderMenus path="/product/calendar" />',
    },
    {
      text: "For a router's links, pass its component in `render` of NavigationMenuLink, NavigationMenuPanelLink and MobileNavLink, and `href` beside it.",
    },
    {
      text: "It takes every prop of Navbar, such as `variant`, `hideOnScroll` and `width`.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes through the bar, and through an open panel after its word." },
    {
      keys: "Enter, Space or Arrow Down on a word",
      action: "Opens its panel. Arrow Down again goes to the first page in it.",
    },
    { keys: "Escape", action: "Closes the panel or the sheet, and goes back to what opened it." },
  ],
  accessibility:
    "The words that open something are buttons that say whether they are open, and the panels hold lists of links. They aren't a menu in the sense of ARIA, which promises keys that people don't expect on a website. The line of text is a link's description, so its name stays short. A mouse opens a panel by resting on its word, a finger by a tap. The links of closed panels are in the server's HTML.",
  motion:
    "The panel fades in, glides from word to word and changes its size in 200 ms, and the sheet slides in. With reduced motion both are there at once.",
} as const satisfies Item;
