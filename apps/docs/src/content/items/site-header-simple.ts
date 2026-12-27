import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-header-simple",
  category: "website-templates",
  family: "site-headers",
  title: "Simple Site Header",
  description: "Logo, a handful of links and two buttons in one row, with a sheet on a phone.",
  keywords: [
    "header",
    "navbar",
    "navigation bar",
    "top bar",
    "sticky header",
    "responsive navigation",
    "logo and links",
  ],
  makeItYours: [
    {
      text: "The links and both buttons stand in `site-header-simple-data.tsx`. Up to six pages fit. For more, or for pages in groups, take Site Header with Menus.",
    },
    {
      text: "`align` puts the links after the logo, in the middle or beside the buttons. `tools` stand before the buttons at every width, such as a search or a switch for dark mode.",
      code: '<SiteHeaderSimple align="center" tools={<ModeToggle />} />',
    },
    {
      text: "To mark the page people are on, pass its address as `path`. A page below it marks its link too.",
      code: '<SiteHeaderSimple path="/pricing/teams" />',
    },
    {
      text: "For somebody who is signed in pass `account`, such as a User Menu: it takes the place of the two buttons. As long as you don't know, set `pending`, and nobody sees “Sign in” flash.",
      code: "<SiteHeaderSimple pending={isLoading} account={user && <AccountMenu user={user} />} />",
    },
    {
      text: "The width at which the links move into the sheet follows from their words, so long ones go earlier, and more than fit on any page stay there. If your logo is wider than 128 px, say so in rem as `logoWidth`. It takes every prop of Navbar, such as `variant`, `hideOnScroll` and `width`.",
      code: '<SiteHeaderSimple brand={<img src={logo} alt="Tolmere" width={200} height={28} />} logoWidth={12.5} />',
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes through the bar, or through the open sheet." },
    { keys: "Enter or Space on Menu", action: "Opens the sheet with all links." },
    { keys: "Escape", action: "Closes the sheet and goes back to its button." },
  ],
  accessibility:
    "The links are a list in a navigation named Main, and there is never a second one of them at a time. The page people are on is marked for a screen reader as well. A place that a link leads to stops below the bar. Put a Skip Link before it. Without scripts all links stand in the bar, on a phone below the logo.",
  motion: "The sheet slides in. With reduced motion it is there at once.",
} as const satisfies Item;
