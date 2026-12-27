import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-header-docs",
  category: "website-templates",
  family: "site-headers-special",
  trades: ["software"],
  title: "Documentation Header",
  description:
    "Search first, the version people read and its parts, and a way out of a version that is old.",
  keywords: [
    "docs header",
    "documentation navbar",
    "version switcher",
    "version menu",
    "search",
    "command palette",
    "handbook",
    "api docs",
  ],
  stage: true,
  usage: `"use client";

import { ThemeToggle, useTheme } from "glowyx-ui";
import { usePathname } from "next/navigation";
import { SiteHeaderDocs } from "@/components/site-header-docs/site-header-docs";

export function Header() {
  const { setMode } = useTheme();
  return (
    <SiteHeaderDocs
      path={usePathname()}
      tools={<ThemeToggle onValueChange={(mode) => setMode(mode)} />}
    />
  );
}`,
  makeItYours: [
    {
      text: "Give it the address of the open page as `path`. Which version people read, which part is marked and where the links to other versions lead all follow from it.",
      code: '<SiteHeaderDocs path="/docs/2/write-together" />',
    },
    {
      text: "`versions` in `site-header-docs-data.tsx` has the folder of each version and all its pages, the newest version first. Let your build write the pages. Somebody who changes the version then stays on the page, or is told that this version lacks it.",
      code: '{ id: "2.8", note: "Security fixes until March 2027", isOld: true, folder: "/docs/2", pages: ["start", "install"] }',
    },
    {
      text: "`isOld` puts a sign on the version, and a line in the second row that leads to the same page of the newest. Both stay in sight, for people who come from a search into the middle of a page. A preview of the next version stands after the one that people should read, or old pages would lead to it.",
    },
    {
      text: "The search looks through `index` of the version. Give it the address of a file, which is then fetched when somebody searches: a list of `title`, `href` and, if you like, `trail`, `heading` and `text`.",
      code: '{ id: "3.2", folder: "/docs", pages, index: "/search/3.2.json" }',
    },
    {
      text: "`results` is the address of a page with all results, such as Site Search Results. The search ends with a link to it, and without scripts it takes the search's place.",
      code: '<SiteHeaderDocs results="/search" />',
    },
    {
      text: "`tools` is the place for a button for light and dark, or for a menu of languages. Below 1024 px it stands at the foot of the sheet.",
    },
    {
      text: "`slash` lets the key / open the search too, where nobody is typing. It is off, as people who speak to their computer set off single keys without meaning to. If you turn it on, offer them a way to turn it off.",
      code: "<SiteHeaderDocs slash />",
    },
  ],
  keyboard: [
    { keys: "Ctrl K or Command K", action: "Opens the search, and closes it again." },
    {
      keys: "Arrow keys, Enter",
      action: "Go through what was found and open it. The focus stays in the field.",
    },
    {
      keys: "Enter, Space or Arrow Down on the version",
      action: "Opens the menu of versions.",
    },
    { keys: "Escape", action: "Closes the search, the menu or the sheet, and goes back." },
  ],
  accessibility:
    "The search is a button that says it opens a dialog, and not a field that jumps away when somebody types. The version's button has the version and what becomes of it as its name, and in the menu the open one is marked. The parts are a navigation of links, and scroll sideways by themselves until the current one is in sight. An old version has a sign, words and a link, so no colour says it alone. Without scripts the menus give way to a row of plain links.",
  motion:
    "The mark glides from part to part, and the sheet slides in. With reduced motion both are there at once.",
} as const satisfies Item;
