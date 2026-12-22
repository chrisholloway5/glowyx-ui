import { componentDocs } from "./components";
import { type Category, categoryTitles } from "./types";

export interface NavGroup {
  title: string;
  items: { title: string; href: string }[];
}

/** The docs sidebar: the guides, then each category that has pages, in the spec's order. Items read like their page titles. */
export const nav: NavGroup[] = [
  {
    title: "Guides",
    items: [{ title: "Getting started", href: "/docs/getting-started/" }],
  },
  ...(Object.keys(categoryTitles) as Category[]).flatMap((category) => {
    const docs = componentDocs.filter((doc) => doc.category === category);
    if (docs.length === 0) return [];
    return [
      {
        title: categoryTitles[category],
        items: docs.map((doc) => ({ title: doc.title, href: `/docs/components/${doc.slug}/` })),
      },
    ];
  }),
];
