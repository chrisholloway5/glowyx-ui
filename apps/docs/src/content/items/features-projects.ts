import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "features-projects",
  category: "website-templates",
  family: "feature-details",
  title: "Features: Selected Work",
  description: "Finished projects as large pictures with name, year and kind, to filter by kind.",
  keywords: ["portfolio", "projects", "case studies", "work", "gallery", "masonry", "filter"],
  makeItYours: [
    {
      text: "The projects stand in `features-projects-data.tsx`. Give each picture its own `ratio`, the width divided by the height: the two columns sort themselves by it, so that both end at about the same place.",
      code: 'picture: <img src="/work/meadow.jpg" alt="A house among hills" />, ratio: 3 / 4',
    },
    {
      text: "The chips are made from the `kind` of the projects, so a kind without a project never shows. With one kind only there are none.",
    },
    {
      text: "The kind that somebody chooses stands in the address: `/work?kind=Gardens` is a link you can send. Hand the page's query over as `search`, and the first HTML has only these.",
      code: "<FeaturesProjects search={await searchParams} />",
    },
    {
      text: '`look="list"` has a line for each project, with place and year, and a small picture that everybody sees. It suits an archive of many.',
      code: '<FeaturesProjects look="list" filter={false} />',
    },
  ],
  accessibility:
    "A list, in which the name of each project is a heading that holds its link. Both columns are filled in the page's order, so the Tab key and the eye go the same way. The chips are radio buttons with a name of their own, and a screen reader hears how many projects are left. Without scripts all projects are there, and the chips aren't.",
} as const satisfies Item;
