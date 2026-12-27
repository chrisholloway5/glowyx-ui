import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-footer-docs",
  category: "website-templates",
  family: "site-footers-special",
  trades: ["software"],
  title: "Documentation Footer",
  description:
    "Where to read on, whether the page helped, who can mend it, and how old its text is.",
  keywords: [
    "docs footer",
    "previous and next",
    "was this helpful",
    "page feedback",
    "edit this page",
    "last updated",
    "handbook",
    "help centre",
  ],
  makeItYours: [
    {
      text: "Give it the page before and the page after, `null` where there is none. An only next link stays at its side. In Documentation Page both follow from the list of pages.",
      code: '<SiteFooterDocs previous={null} next={{ title: "Install it", href: "/docs/install" }} />',
    },
    {
      text: "The answers go nowhere yet. `send` in `site-footer-docs-question.tsx` is yours to fill in. It runs with the first press, and again with the same `id` when somebody writes or thinks again. Then change `labels.thanks`, which says that nothing was sent.",
      code: 'await fetch("/api/feedback", { method: "POST", body: JSON.stringify(answer) });',
    },
    {
      text: "`path` is the address of the page. The browser remembers the answer under it, and on the next visit says what it was in place of asking again. Pass it wherever one footer serves all pages.",
      code: '<SiteFooterDocs path="/docs/write-together" />',
    },
    {
      text: "`changed` is the day on which the text changed. Take it from the text's own history and not from the build, or every page looks new after each release.",
      code: '<SiteFooterDocs changed="2026-11-30" locale="en-GB" />',
    },
    {
      text: "`edit` leads to the place where the text is written. Whatever you leave out leaves no gap.",
      code: "<SiteFooterDocs edit={null} question={false} version={null} />",
    },
  ],
  keyboard: [
    { keys: "Arrow keys on Yes and No", action: "Go from one to the other." },
    { keys: "Ctrl Enter or Command Enter in the text", action: "Sends it." },
  ],
  accessibility:
    "The two links are a navigation with a name, and each says its direction and the title of its page. Yes and No are a group named by the question. The thanks, and the second question after a No, are said by a screen reader, and the text box takes nobody's focus. Without scripts the question isn't there, as nobody could answer it, and on paper the links and the question are left out.",
} as const satisfies Item;
