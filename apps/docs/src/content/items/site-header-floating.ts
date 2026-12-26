import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-header-floating",
  category: "website-templates",
  family: "site-headers",
  title: "Floating Site Header",
  description:
    "A pill above the page that draws together as people scroll, and unrolls on a phone.",
  keywords: [
    "header",
    "navbar",
    "floating navbar",
    "pill navigation",
    "sticky header",
    "island",
    "landing page header",
  ],
  makeItYours: [
    {
      text: "The name, the mark and the links stand in `site-header-floating-data.tsx`. All links show at once, so keep them to five short words. For more pages take Site Header with Menus. The button has one to three words. Where a phone has no room for it, as with very large text, it stands at the end of the menu.",
    },
    {
      text: "As people scroll, the name draws in behind the mark. Without a mark (`mark={null}`) it stays.",
    },
    {
      text: "`over` lays the bar on the first section, for a hero with a picture or a ground of its own. Leave about 6rem free above the words there.",
      code: "<SiteHeaderFloating over />",
    },
    {
      text: "To mark the page people are on, pass its address as `path`.",
      code: '<SiteHeaderFloating path="/docs/start" />',
    },
    {
      text: "The corners follow the theme's `--radius`: a theme with sharp corners has a sharp bar.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes through the bar, and on a phone through the open list." },
    { keys: "Enter or Space on Menu", action: "Unrolls the list on a phone, or rolls it up." },
    { keys: "Escape", action: "Rolls the list up and goes back to its button." },
  ],
  accessibility:
    "The logo keeps its name for screen readers while only the mark shows. Places that a link leads to stop below the bar. On a phone the button says whether the list is open, and going on past the list closes it. Without scripts the list is open from the start. The bar is see-through a little, and solid for people who ask for less transparency.",
  motion:
    "The bar changes its width once, in 200 ms, 80 px down the page, and goes back 40 px from the top. With reduced motion it does so at once.",
} as const satisfies Item;
