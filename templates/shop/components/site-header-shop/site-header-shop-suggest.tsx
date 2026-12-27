import { findText, formatMoney, ShopPicture, sampleProducts } from "glowyx-ui";
import { departments, type SuggestionGroup } from "./site-header-shop-data";

/** Every word that was typed is in the text, in any order. */
const fits = (text: string, words: readonly string[]) =>
  words.every((word) => findText(text, [word]).length > 0);

const priceOf = (prices: readonly string[]) => {
  const sorted = [...prices].sort((a, b) => Number(a) - Number(b));
  const lowest = formatMoney(sorted[0] ?? "0", { currency: "EUR", locale: "en-IE" });
  return sorted[0] === sorted.at(-1) ? lowest : `From ${lowest}`;
};

/** Stands in for your server, with the goods of the samples. It loads when somebody first types. */
export async function suggest({ query }: { query: string }): Promise<readonly SuggestionGroup[]> {
  const words = query.trim().split(/\s+/);
  const places = departments
    .flatMap(({ label, href, sorts }) => [{ label, href }, ...sorts])
    .filter(({ label }) => fits(label, words));
  const goods = sampleProducts.filter(({ name }) => fits(name, words));
  return [
    {
      label: "Goods",
      items: goods.slice(0, 4).map(({ name, slug, pictures, variants }) => ({
        label: name,
        href: `/goods/${slug}`,
        note: priceOf(variants.map(({ price }) => price)),
        picture: pictures[0] && (
          <ShopPicture picture={pictures[0]} alt="" className="aspect-auto size-full" />
        ),
      })),
    },
    { label: "Departments", items: places.slice(0, 2) },
  ].filter(({ items }) => items.length > 0);
}
