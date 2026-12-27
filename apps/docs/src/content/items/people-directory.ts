import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "people-directory",
  title: "People Directory",
  description: "Everybody by name, team or place, with who is in today and how to reach them.",
  category: "app-templates",
  family: "work-lists",
  keywords: [
    "staff directory",
    "company directory",
    "employee list",
    "org chart",
    "phone book",
    "who is in",
    "contacts",
  ],
  makeItYours: [
    {
      text: "Pass `people`, `teams` and `places`. Nothing of anybody is shown that you don't put in: leave out the phone, and there is no button to call.",
    },
    {
      text: "For a large company `people` can be a function. It gets the search, the team, the place and the `cursor` of the last answer, and answers with the next ones. An answer to an older search is dropped, and `signal` ends it.",
      code: `const people = ({ query, team, place, cursor, signal }) =>
  get(\`/api/people?\${new URLSearchParams({ query, team, place, cursor: cursor ?? "" })}\`, signal);`,
    },
    {
      text: "`sortAs` is what a name is sorted and lettered by, such as the family name. Names in another script than the page's stand at the end, under a letter of their own.",
    },
    {
      text: "The search, team and place stand in the address. The view is kept in the reader's browser; pass `view` to decide it yourself.",
    },
  ],
  accessibility:
    "Cards are a list with a heading for each person, and the letters are a `nav` of links to them. Presence, night and being new are words, not colours. Call and write are links named after the person.",
  motion: "None.",
} as const satisfies Item;
