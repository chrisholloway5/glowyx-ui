import { blockDocs } from "./blocks";
import { componentDocs } from "./components";
import { type Category, categoryTitles } from "./types";

export interface NavGroup {
  title: string;
  items: { title: string; href: string }[];
}

/**
 * The docs sidebar: the guides, then each category that has pages, in the spec's order, with its
 * blocks after its components. Items read like their page titles.
 */
export const nav: NavGroup[] = [
  {
    title: "Guides",
    items: [{ title: "Getting started", href: "/docs/getting-started/" }],
  },
  ...(Object.keys(categoryTitles) as Category[]).flatMap((category) => {
    const inCategory = (doc: { category: Category }) => doc.category === category;
    const items = [
      ...componentDocs
        .filter(inCategory)
        .map(({ title, slug }) => ({ title, href: `/docs/components/${slug}/` })),
      ...blockDocs
        .filter(inCategory)
        .map(({ title, slug }) => ({ title, href: `/docs/blocks/${slug}/` })),
    ];
    return items.length > 0 ? [{ title: categoryTitles[category], items }] : [];
  }),
];
