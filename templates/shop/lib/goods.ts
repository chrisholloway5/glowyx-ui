import {
  addDays,
  type PlainDate,
  type ShopPhoto,
  type ShopProduct,
  type ShopReview,
} from "glowyx-ui";
import { articles } from "../content/goods";
import { addressOf } from "../content/pages";
import { reviews } from "../content/reviews";
import { type Country, makers, newForDays } from "../content/shop";
import { colourIn, pictureWords } from "../content/words";
import { dayIn } from "./arrival";
import type { Article, Kind } from "./article";
import type { ShelfProduct } from "./prices";

/**
 * The assortment as the pages take it. All of it hangs on content/goods.ts, so nothing that runs in a browser may
 * import this file: it would bring every article along. Pages hand on what they show, and the rest asks the server.
 */

const bySlug = new Map(articles.map((article) => [article.slug, article]));
export const articleOf = (slug: string): Article | undefined => bySlug.get(slug);

const byKind = new Map(
  articles.flatMap((article) => article.kinds.map((kind) => [kind.id, { article, kind }] as const)),
);
/** What came into the shop on this day or later is called new, by the day on which the site is built. */
export const newSince: PlainDate = addDays(dayIn(Date.now()), -newForDays);

/** What stands behind a number of the stock. */
export const kindOf = (id: string): { article: Article; kind: Kind } | undefined => byKind.get(id);

/** "Blue, 8 litres". Nothing for what there is in one kind only. */
export const kindWords = ({ options }: Pick<Kind, "options">): string =>
  Object.entries(options)
    .map(([name, value]) => (name === "Colour" ? colourIn(value) : value))
    .join(", ");

/**
 * The files in public/goods, by the article and its colour: the thing alone with a clear ground, cut close, for the
 * boards; `wall`, four wide and five high, before its wall; `near`, a part of it; and `measures`, one for all colours.
 */
export function fileOf(article: Article, colour?: string, kind?: "wall" | "near" | "measures") {
  const painted = colour && kind !== "measures" ? `-${colour.toLowerCase()}` : "";
  return addressOf(`/goods/${article.slug}${painted}${kind ? `-${kind}` : ""}.svg`);
}

const coloursOf = ({ options }: Article): readonly (string | undefined)[] =>
  options.find(({ name }) => name === "Colour")?.values.map(({ value }) => value) ?? [undefined];

const shows = (colour: string | undefined) => (colour ? { shows: { Colour: colour } } : {});

/** For the boards: each colour once, as large as it is. */
const cutOut = (article: Article): ShopPhoto[] =>
  coloursOf(article).map((colour) => ({
    src: fileOf(article, colour),
    alt: article.name,
    width: article.size.width * 10,
    height: article.size.height * 10,
    ...shows(colour),
  }));

/** For its own page. */
const photos = (article: Article): ShopPhoto[] => [
  ...coloursOf(article).flatMap((colour) =>
    (["wall", "near"] as const).map((kind) => ({
      src: fileOf(article, colour, kind),
      alt: pictureWords[kind](article.name, colour && colourIn(colour)),
      width: 800,
      height: 1000,
      ...shows(colour),
    })),
  ),
  {
    src: fileOf(article, undefined, "measures"),
    alt: pictureWords.measures(article.name, article.size),
    width: 800,
    height: 1000,
  },
];

/** The small picture of a line. What is long and thin is shown from near, or nobody would see it. */
export const thumbOf = (article: Article, kind: Kind): string =>
  fileOf(
    article,
    kind.options.Colour,
    article.size.height > article.size.width * 2.6 ? "near" : "wall",
  );

const reviewsOf = (slug: string) => reviews.filter(({ article }) => article === slug);

/** The stars, worked out from what buyers wrote. */
function starsOf(slug: string): Pick<ShopProduct, "rating" | "reviews" | "distribution"> {
  const all = reviewsOf(slug);
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const { rating } of all) distribution[rating] += 1;
  const sum = all.reduce((stars, { rating }) => stars + rating, 0);
  return {
    rating: all.length > 0 ? Math.round((sum / all.length) * 10) / 10 : null,
    reviews: all.length,
    distribution,
  };
}

/** What people wrote about an article, as Product Reviews takes it. */
export const reviewsFor = (slug: string): ShopReview[] =>
  reviewsOf(slug).map(({ article, kind, reply, ...review }, at) => ({
    ...review,
    id: `${article}-${at + 1}`,
    productId: article,
    lang: "en",
    facts: kind ? [{ label: pictureWords.bought, value: kind }] : [],
    photos: [],
    verified: true,
    ...(reply && { reply: { author: pictureWords.us, date: review.date, text: reply } }),
  }));

const variantsOf = ({ kinds }: Article): ShelfProduct["variants"] =>
  kinds.map(({ id, options, price, was, prices, stock }) => ({
    ...{ id, options, price, stock, available: stock > 0 },
    ...(was && { was }),
    ...(prices && { prices }),
  }));

/** What a list needs of an article. It is sent with the page once for each, so it carries nothing else. */
export const toShelf = (article: Article): ShelfProduct => ({
  id: article.slug,
  slug: article.slug,
  name: article.name,
  maker: makers[article.maker].name,
  category: article.department,
  description: "",
  options: article.options,
  variants: variantsOf(article),
  pictures: cutOut(article),
  facts: [],
  care: [],
  ...starsOf(article.slug),
  addedAt: article.since as PlainDate,
  taxRate: 0,
  size: article.size,
});

/** All of an article, for its own page. */
export function toProduct(article: Article): ShelfProduct {
  const { name, trade } = makers[article.maker];
  return {
    ...toShelf(article),
    maker: pictureWords.madeBy(name, trade),
    description: article.short,
    pictures: photos(article),
    facts: article.facts,
    care: article.care,
  };
}

/** The rate of an article where it goes to. */
export const taxOf = ({ tax }: Article, country: Country): number => country.tax[tax];
