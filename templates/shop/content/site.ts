import { articles } from "./goods";
import { type Page, pageAt, pages, shelfPage } from "./pages";
import { departments } from "./shop";

export { type Page, site } from "./pages";

/** The page of one article. */
export const goodsPage = (slug: string): Page | undefined => {
  const article = articles.find((each) => each.slug === slug);
  return article && pageAt(`/goods/${article.slug}`, article.name, article.short);
};

/** Every page there is, for the sitemap and the pictures of shared links: with those that are made from a list. */
export const allPages = (): Page[] =>
  [
    ...Object.values(pages),
    ...departments.map(({ id }) => shelfPage(id)),
    ...articles.map(({ slug }) => goodsPage(slug)),
  ].filter((each) => each !== undefined);
