import { toMinor } from "glowyx-ui";
import { articles } from "../content/goods";
import { departments, makers, ownCurrency } from "../content/shop";
import { colourIn } from "../content/words";
import type { Article } from "./article";
import type { Entry } from "./find";
import { thumbOf } from "./goods";

/** What the browser is sent of the whole assortment, and only when somebody searches: see app/lists/[list]/route.ts. */
export const toEntry = (article: Article): Entry | undefined => {
  const cents = ({ price }: { price: string }) => toMinor(price, ownCurrency);
  const [cheapest] = [...article.kinds].sort((a, b) => cents(a) - cents(b));
  if (!cheapest) return undefined;
  const maker = makers[article.maker];
  const department = departments.find(({ id }) => id === article.department);
  return {
    slug: article.slug,
    name: article.name,
    department: article.department,
    picture: thumbOf(article, article.kinds[0] ?? cheapest),
    price: cheapest.price,
    ...(cheapest.prices && { prices: cheapest.prices }),
    from: article.kinds.some((kind) => cents(kind) !== cents(cheapest)),
    words: [
      ...article.also,
      ...article.options.flatMap(({ name, values }) =>
        values.map(({ value }) => (name === "Colour" ? colourIn(value) : value)),
      ),
      maker.name,
      maker.trade,
      department?.name ?? "",
    ],
  };
};

export const entries = (): Entry[] => articles.flatMap((article) => toEntry(article) ?? []);
