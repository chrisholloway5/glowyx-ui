import { type ShopPhoto, sampleProducts, sampleShop } from "glowyx-ui";

export interface Category {
  name: string;
  href: string;
  /** Without one its place stays, plain. */
  picture?: ShopPhoto | undefined;
  /** How many things are in it. Left out, nothing is said. */
  count?: number | undefined;
  isNew?: boolean | undefined;
}

/** What people read, by the names of the props. */
export const text = {
  title: "What are you looking for?",
};

export const more: { label: string; href: string } | null = { label: "All goods", href: "/goods" };

/** One to twelve of them leave no hole in the grid. Yours come from your shop system. */
export const categories: readonly Category[] = sampleShop.departments
  .slice(0, 6)
  .map(({ id, name, picture }) => ({
    name,
    href: `/c/${id}`,
    picture,
    count: sampleProducts.filter(({ category }) => category === id).length,
    isNew: id === "linen",
  }));

export const labels = {
  isNew: "New",
  count: (count: number) => (count === 1 ? "1 thing" : `${count} things`),
  /** The arrows of the row, which show to people with a mouse. */
  previous: "Back",
  next: "On",
};
