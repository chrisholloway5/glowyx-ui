import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-header-fullscreen",
  title: "Full Screen Menu Header",
  description: "Only a logo and the word Menu; pressing it opens a stage with huge links.",
  category: "website-templates",
  family: "site-headers-special",
  trades: ["agency"],
  keywords: [
    "fullscreen menu",
    "overlay menu",
    "full page navigation",
    "studio header",
    "hamburger menu on desktop",
    "takeover menu",
  ],
  stage: true,
  usage: `import { SiteHeaderFullscreen } from "@/components/site-header-fullscreen/site-header-fullscreen";

export default function Page() {
  return (
    <>
      <SiteHeaderFullscreen path="/work" />
      <main>…</main>
    </>
  );
}`,
  picture: { press: "Menu" },
  makeItYours: [
    {
      text: "Take it for up to six pages, and where a picture is worth more than a bar: whoever comes finds the pages only after a press. For more of them, or a shop, take Site Header with Menus.",
    },
    {
      text: "The links stand in `site-header-fullscreen-data.tsx`. `note` says at the end of a line what waits behind it, and `picture` shows on a wide window while its link has the pointer or the focus. Both may be left out.",
      code: '{ label: "Work", href: "/work", note: "46 places", picture: <img src="/work.webp" alt="" /> }',
    },
    {
      text: "`path` marks the page people are on. `stage` is the ground of the open menu, `inverse` is dark in both modes:",
      code: '<SiteHeaderFullscreen path="/work" stage="default" />',
    },
    {
      text: "Over a large picture at the top of the page take the `clear` look of Navbar, with the tone that reads on it:",
      code: '<SiteHeaderFullscreen variant="clear" tone="light" />',
    },
    {
      text: "The browser's Back closes the menu. If your router keeps a history of its own, try that first, and take `backCloses` out of `site-header-fullscreen-menu.tsx` if they disagree.",
    },
  ],
  keyboard: [
    {
      keys: "Enter or Space on Menu",
      action: "Opens the stage, with the focus on its first link.",
    },
    { keys: "Tab", action: "Goes through the links and stays in the stage." },
    { keys: "Escape", action: "Closes it, with the focus back on Menu." },
  ],
  accessibility:
    "The stage is a modal dialog named “Menu”, and the page below it neither scrolls nor hears a key. Its first element is the button that closes it, which lies exactly over the one that opened it. Pictures are hidden from screen readers, the notes are part of their links. On a low window the stage scrolls. Without scripts all links stand below the logo.",
  motion:
    "The stage comes down like a curtain in 400 ms, the two lines turn into a cross, and the pictures fade over each other. With reduced motion all of it is there at once.",
} as const satisfies Item;
