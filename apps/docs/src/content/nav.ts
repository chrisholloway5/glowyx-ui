import { blockDocs } from "./blocks";
import { componentDocs } from "./components";
import { type Category, categoryTitles } from "./types";

export interface NavGroup {
  title: string;
  items: { title: string; href: string }[];
}

export interface CatalogueGroup {
  category: Category;
  title: string;
  items: { title: string; href: string; description: string }[];
}

/** Each category that has pages, in the spec's order, with its blocks after its components. */
export const catalogue: CatalogueGroup[] = (Object.keys(categoryTitles) as Category[]).flatMap(
  (category) => {
    const pages = (docs: (typeof componentDocs | typeof blockDocs)[number][], folder: string) =>
      docs
        .filter((doc) => doc.category === category)
        .map(({ title, slug, description }) => ({
          title,
          href: `/docs/${folder}/${slug}/`,
          description,
        }));
    const items = [...pages(componentDocs, "components"), ...pages(blockDocs, "blocks")];
    return items.length > 0 ? [{ category, title: categoryTitles[category], items }] : [];
  },
);

/** The docs sidebar: the guides, then the catalogue. Items read like their page titles. */
export const nav: NavGroup[] = [
  {
    title: "Guides",
    items: [
      { title: "Getting started", href: "/docs/getting-started/" },
      { title: "Components", href: "/docs/components/" },
    ],
  },
  ...catalogue.map(({ title, items }) => ({
    title,
    // Without the descriptions: the sidebar is a client component, and every page sends it this list.
    items: items.map(({ title, href }) => ({ title, href })),
  })),
];
