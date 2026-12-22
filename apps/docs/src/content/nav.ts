import { componentDocs } from "./components";
import { type Category, categoryTitles } from "./types";

export interface NavGroup {
  title: string;
  items: { title: string; href: string }[];
}

/** The docs sidebar: "Getting started", then each category that has pages, in the spec's order. */
export const nav: NavGroup[] = [
  {
    title: "Getting started",
    items: [{ title: "Installation", href: "/docs/getting-started/" }],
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
