import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "blog-list",
  category: "website-templates",
  family: "blog-lists",
  title: "Blog: Titles and Dates",
  description: "Articles as plain lines with date, title and a sentence, without any pictures.",
  keywords: ["blog", "notes", "articles", "archive", "journal", "most read", "minimal"],
  makeItYours: [
    {
      text: "The notes stand in `blog-list-data.tsx`, or come from your files as `notes`. An empty list says so in a line, and one note looks as good as fifty.",
      code: "<BlogList notes={await getNotes()} more={null} />",
    },
    {
      text: '`look="compact"` has one line for each and suits a home page. `look="ranked"` is the list of the most read: it shows the first five in the order you give, and says above them what was counted.',
      code: '<BlogList look="ranked" notes={mostRead} period="Read most this week" />',
    },
    {
      text: "A note on another site has its name behind the title, with an arrow. One in another language says so with `lang`, and is read out in the right voice.",
      code: '{ title: "Een tafel voor tien", lang: "nl", href: "/nl/tafel", date: "2026-04-18" }',
    },
  ],
  accessibility:
    "A list, and an ordered one when it is a ranking: its large figures are the list's own, so a screen reader says them. In the page the title comes before its date, which stands before it on the screen. A title that somebody has read turns quiet.",
} as const satisfies Item;
