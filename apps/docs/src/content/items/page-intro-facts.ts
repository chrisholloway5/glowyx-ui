import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "page-intro-facts",
  category: "website-templates",
  family: "page-intros",
  title: "Page Opening with Facts",
  description:
    "Title at the start, a list of hard facts at the end: for projects, services and jobs.",
  keywords: ["case study", "project page", "job advert", "course", "service", "details", "hero"],
  makeItYours: [
    {
      text: "The facts stand in `page-intro-facts-data.tsx`, two to eight of them. One without a value is left out, so a job without a closing date shows no empty line.",
      code: '{ term: "Pay", value: "48,000 to 56,000 a year" }',
    },
    {
      text: "A value with several lines, such as the people of a project, is a list: they stand below each other, and its term stays beside the first. With `href` it is a link.",
    },
    {
      text: 'The picture is the largest thing on the page, so load it at once: `priority` with the image of Next.js, `fetchPriority="high"` with an `img`. `null` leaves it out.',
      code: '<PageIntroFacts picture={<img src="/work/harbour.jpg" alt="Signs on a quay" fetchPriority="high" />} />',
    },
  ],
  accessibility:
    "The title is the page's h1 and comes before the facts at every width. The facts are a description list, which a screen reader reads in pairs, a value of three lines with its one term. A link in a value is read with its term.",
} as const satisfies Item;
