import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "page-intro-plain",
  category: "website-templates",
  family: "page-intros",
  title: "Page Opening",
  description: "The top of an inside page: where people are, its title and one sentence.",
  keywords: ["page header", "breadcrumb", "title", "subpage", "banner", "intro"],
  makeItYours: [
    {
      text: "The words and the path stand in `page-intro-plain-data.tsx`, and each is a prop as well, since every page has its own:",
      code: '<PageIntroPlain\n  trail={[{ label: "Home", href: "/" }, { label: "Terms of use" }]}\n  title="Terms of use"\n  description="What we promise each other, in plain words."\n  date="2026-03-14"\n  action={null}\n/>',
    },
    {
      text: '`look` is the ground: `"muted"`, `"plain"`, `"pattern"` or `"picture"`. The `picture` is an `img` or any element that fills its box. It lies under a veil that keeps the words readable, even on a white photograph.',
    },
    {
      text: '`align="center"` puts everything on one axis, for a page with little on it.',
    },
    {
      text: "On a phone a link to the page above takes the place of the path. `trail={[]}` leaves the path out and keeps its line, so that the titles of all pages stand at the same height, and `null` gives the line up too.",
    },
    {
      text: "BreadcrumbsTrail in the section's file takes `renderLink` for a router's links, and `structuredData` to tell search engines the path.",
    },
  ],
  accessibility:
    "A section named by its title, the page's h1. The path comes before it: a navigation named Breadcrumbs, whose last entry is marked as the page people are on. The day of the last change has words in front of it, and its exact date is in the markup. A pattern or a picture is hidden from screen readers, and nothing moves.",
} as const satisfies Item;
