import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "changelog-page",
  category: "website-templates",
  family: "product-news",
  title: "Changelog",
  description: "What changed and when: releases by date, with a search and kinds to filter.",
  keywords: ["changelog", "release notes", "what's new", "updates", "versions", "product news"],
  makeItYours: [
    {
      text: "The releases stand in `changelog-page-data.tsx`, the newest first. Only a day and a title have to be there. Say what a change means to people who use it, and leave the `id` as it is for good, since links from elsewhere lead to it.",
    },
    {
      text: "`notice` is for what people have to do themselves. It stands in a box of its own, before the changes.",
    },
    {
      text: "`link` leads to a page that tells more, for the few releases that need one. Say in its words what is there.",
    },
    {
      text: "The first five are in sight, and a button brings the next. `first` is another number. All of them are in the page, so a link to an old one shows it.",
    },
    {
      text: "The feed is made of the same list. Take `toAtom` from Feed XML, and give `follow` the address:",
      code: 'import { toAtom } from "@/lib/feed-xml";\n\nexport const dynamic = "force-static";\n\nconst page = "https://loomferry.example/changelog";\n\nexport const GET = () =>\n  new Response(\n    toAtom({\n      title: "New in Loomferry",\n      url: page,\n      feedUrl: page + ".xml",\n      entries: releases.map(({ id, date, title, description }) => ({\n        id: page + "#" + id,\n        url: page + "#" + id,\n        title,\n        updated: date,\n        summary: description,\n      })),\n    }),\n    { headers: { "Content-Type": "application/atom+xml" } },\n  );',
    },
    {
      text: "The title is the page's `h1`. Give `headingLevel={2}` where the page has another one.",
    },
  ],
  accessibility:
    "The releases are a list, and each title is a heading that links to its own place, so people can go from one to the next. The kinds of changes are words, and the dots beside them only colour. A screen reader hears how many changes a search or a filter leaves. The button for earlier releases moves the focus to the first one it brings.",
  keyboard: [
    {
      keys: "Tab",
      action: "Moves to the kinds of changes, the search and the titles of the releases.",
    },
    { keys: "Arrow keys", action: "Move to another kind of change and show it." },
  ],
} as const satisfies Item;
