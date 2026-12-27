import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "blog-archive",
  category: "website-templates",
  family: "blog-lists",
  title: "Blog: By Year",
  description: "Every piece you ever published in one line each, by year and month, with a search.",
  keywords: ["archive", "blog archive", "all posts", "by year", "table of contents", "back issues"],
  makeItYours: [
    {
      text: "Pass all your pieces, in any order. A line needs an id, an address, a title, a day and a subject, and an article of the other sections has them.",
      code: "<BlogArchive pieces={articles} topics={topics} />",
    },
    {
      text: "A year without a piece isn't mentioned. To say why there is none, write it into `gaps` under the year's number.",
    },
    {
      text: "The search looks at titles alone, and says so. Give `inside` the address of a file with the words of every piece by its id, and it finds those too and shows the place with the words marked. Write the file in your build. A browser asks for it once somebody goes into the field.",
      code: '<BlogArchive pieces={articles} inside="/words.json" />',
    },
    {
      text: "Words and subject stand in the address as `find` and `topic`, so a link brings them again, and Back takes a subject away.",
    },
    {
      text: "From 400 pieces on the browser draws only the years that are near. Its own search still finds them all.",
    },
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Goes from the search to the years, to the subjects and through the pieces.",
    },
    { keys: "Arrow keys on a subject", action: "Choose the next one." },
    { keys: "Escape in the search", action: "Empties it." },
  ],
  accessibility:
    "The title is the page's `h1`, a year an `h2` and a month an `h3`, each with a list below it. The years are a navigation that says how many pieces each has and which one people are in. How much a search has found is read out. The whole list is in the server's HTML and works without a script. Dates are calendar days, so 1 January is no December elsewhere.",
  motion:
    "The bars beside the years change their length in 200 ms, and at once with reduced motion.",
} as const satisfies Item;
