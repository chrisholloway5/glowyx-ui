import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "team-hiring",
  category: "website-templates",
  family: "team",
  title: "Team: With Free Places",
  description: "The team's faces, and among them empty chairs that lead to the open jobs.",
  keywords: ["we're hiring", "open positions", "careers", "jobs", "join us", "vacancies", "team"],
  makeItYours: [
    {
      text: "People and places stand in `team-hiring-data.tsx`. `beside` is the `id` of the colleague that a new one would sit next to. On a phone the places come below the faces, one to a row.",
      code: '{ role: "Gardener", href: "/jobs/gardener", about: "Four days, from March", beside: "kofi" }',
    },
    {
      text: "With `closes`, a place goes by itself: the day after, at midnight in your `timeZone`, its chair is gone and the count is right. Pass `now` from a page that your server makes for each visit, and it is gone from the HTML too.",
      code: '<TeamHiring\n  places={[{ role: "Gardener", href: "/jobs/gardener", closes: "2027-03-31" }]}\n  now={Date.now()}\n/>',
    },
    {
      text: "With an empty list the section says “No free places just now.” and offers the address in `note`. So write a title that stays true without a free place.",
    },
    {
      text: "The three facts are for what somebody could check: the days, the pay, how you choose. Leave out what every firm says.",
    },
    {
      text: "The words of the count have a form for each number that your language tells apart.",
      code: 'count: { one: "{count} місце", few: "{count} місця", many: "{count} місць" }',
    },
  ],
  accessibility:
    "A section named by its title. The people and the free places are two lists, each with a heading, also where they stand in one grid. A free place is a link with its state in the name, “Gardener, free place”, and the whole chair can be pressed. The portraits are decoration beside the names, and the dashed edge has 3:1 against its ground.",
} as const satisfies Item;
