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
      text: "Pass `people`, `teams` and `places`. Nothing of anybody is shown that you don't put in: leave out the phone, and there is no link to call. What you do put in reaches the browser, also what isn't shown, such as `sortAs` and `manager`: leave out what this reader may not know.",
    },
    {
      text: "For a large company `people` can be a function. It gets the search, the team, the place and the `cursor` of the last answer, and answers with the next ones. Answer in the order of the names, or new people push in between. An answer to an older search is dropped, and `signal` ends it. After 30 seconds without one people can try again.",
      code: `const people = ({ query, team, place, cursor, signal }) =>
  get(\`/api/people?\${new URLSearchParams({ query, team, place, cursor: cursor ?? "" })}\`, signal);`,
    },
    {
      text: "`sortAs` is what a name is sorted and lettered by, such as the family name. The letters are those of the language: Å stands alone in Swedish, Ch in Czech. Names in another script than the page's stand at the end, and what begins with a digit at the start.",
    },
    {
      text: "The search, team and place stand in the address. The view is kept in the reader's browser; pass `view` to decide it yourself.",
    },
    {
      text: "By team, everybody stands below their `manager`, if both are in one team. Of more than 100 people only the teams show at first.",
    },
    {
      text: "With a router of your own, pass `renderLink` for the links and `navigate` for what stands in the address, from a client component of yours. Hand the page's `searchParams` on as `address`, and the server draws what was asked for.",
      code: `<PeopleDirectory
  renderLink={({ href }) => <NextLink href={href} />}
  navigate={(search) => router.replace(pathname + search, { scroll: false })}
  address={address}
/>`,
    },
  ],
  accessibility:
    "Cards are a list with a heading for each person, and the letters are a `nav` of links to them. Presence, night and being new are words, not colours. The address and the number are there to read.",
  motion: "None.",
} as const satisfies Item;
