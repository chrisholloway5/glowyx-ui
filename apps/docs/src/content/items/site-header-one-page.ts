import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-header-one-page",
  category: "website-templates",
  family: "site-headers",
  title: "One-page Header",
  description:
    "Links to the parts of a single page, with the current one marked, and an action that joins when it is needed.",
  keywords: [
    "single page website",
    "anchor links",
    "scroll spy",
    "event page",
    "sticky navigation",
    "section navigation",
    "landing page header",
  ],
  stage: true,
  usage: `import {
  SiteHeaderOnePage,
  SiteHeaderOnePageBar,
} from "@/components/site-header-one-page/site-header-one-page";

export default function Page() {
  return (
    <>
      <SiteHeaderOnePage opening="get-ticket" />
      <main id="top">
        <a id="get-ticket" href="#tickets">Get a ticket</a>
        <section id="programme">…</section>
        <section id="tickets">…</section>
      </main>
      <footer>…</footer>
      <SiteHeaderOnePageBar />
    </>
  );
}`,
  makeItYours: [
    {
      text: "`SiteHeaderOnePageBar` is for phones, where the links don't fit into the header. Put it last on the page, after the footer: it sticks to the window's foot and has its own room at the end, so it hides nothing there.",
    },
    {
      text: "Whether the links fit into the header follows from their words, the button's, and `logoWidth` beside the logo in the data file. The bar goes where they do. If you give the header `parts` or `labels` as props, give the bar the same ones.",
      code: "<SiteHeaderOnePageBar parts={parts} />",
    },
    {
      text: "The parts stand in `site-header-one-page-data.tsx`, in the order of the page. Each `id` is that of a section, or of its heading.",
      code: '{ id: "programme", label: "Programme" }',
    },
    {
      text: "`opening` is the `id` of the button that the top of your page has for the same thing. The one in the bar comes when that has left the window, and the links don't move.",
      code: '<SiteHeaderOnePage opening="get-ticket" />',
    },
    {
      text: "For smooth jumps put `scroll-behavior: smooth` on `html`, inside `@media (prefers-reduced-motion: no-preference)`.",
    },
  ],
  keyboard: [
    {
      keys: "Enter on a part",
      action: "Goes there. The focus goes along, so Tab goes on from that part.",
    },
    { keys: "Escape in the list of a phone", action: "Closes it, with the focus on its button." },
  ],
  accessibility:
    "The current part has `aria-current` in the bar and in the list. On a phone a bar at the foot says its name and “3 of 5”, and opens the list near the thumb. What is scrolled into view stops above that bar and below the header. While the action stays away it is out of the order of Tab too. A jump takes the place of the address and adds none, so “Back” leaves the page in one step. Without a script all links stand in the header.",
  motion:
    "The line under the current part unfolds in a moment. With reduced motion it is there at once.",
} as const satisfies Item;
