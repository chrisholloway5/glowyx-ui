"use client";

import {
  addressField,
  type BreadcrumbsEntry,
  Button,
  type DeliveryWay,
  useAddressState,
  useNow,
} from "glowyx-ui";
import { useMemo } from "react";
import { ProductPage, type ProductPageProps } from "@/components/product-page/product-page";
import { useTill } from "@/components/till";
import { articleWords } from "@/content/article-words";
import { mostOfOne } from "@/content/shop";
import { arrivalOf } from "@/lib/arrival";
import type { Article } from "@/lib/article";
import { inMoney, type ShelfProduct } from "@/lib/prices";
import { tellWhenBack } from "@/lib/server";
import { unitPrice } from "@/lib/unit-price";
import { useCountry } from "@/lib/use-country";
import { useLive } from "@/lib/use-live";

export interface ArticleBuyProps {
  product: ShelfProduct;
  tax: Article["tax"];
  unit?: Article["unit"] | undefined;
  /** The small picture of each kind, by its number. */
  thumbs: Readonly<Record<string, string>>;
  trail: readonly BreadcrumbsEntry[];
}

const fields = { size: addressField.text("") };

/** An article with all that it takes to buy it: its price and stock of this moment, in the money of the country. */
export function ArticleBuy({ product, tax, unit, thumbs, trail }: ArticleBuyProps) {
  const { country } = useCountry();
  const { currency } = country;
  const { basket, setAdded } = useTill();
  const ids = useMemo(() => product.variants.map(({ id }) => id), [product]);
  const { live, failed, ask } = useLive(ids, country.code);
  const [{ size }] = useAddressState(fields);
  const now = useNow();

  const shown = useMemo(() => {
    const priced = inMoney(product, currency, live);
    return { ...priced, unit: unit && unitPrice(priced, unit, size, currency) };
  }, [product, currency, live, unit, size]);

  const [way] = country.ways;
  const arrival = way && now ? arrivalOf(way.days, now) : undefined;
  const delivery: DeliveryWay | null = way
    ? {
        ...(arrival
          ? {
              arrives:
                arrival.first === arrival.last
                  ? arrival.first
                  : ([arrival.first, arrival.last] as const),
              orderBy: arrival.orderBy,
            }
          : { arrivesText: articleWords.within(...way.days) }),
        price: way.price,
        freeFrom: way.freeFrom,
      }
    : null;

  const onAdd: ProductPageProps["onAdd"] = ({ variant, quantity }) => {
    const { id, options, price, stock = 0 } = variant;
    const there = basket.lines.find((line) => line.id === id)?.quantity ?? 0;
    if (stock <= 0) return { error: articleWords.soldOut };
    if (there >= stock) return { error: articleWords.allYours(stock) };
    if (there >= mostOfOne) return { error: articleWords.most(mostOfOne) };
    basket.add({
      ...{ id, slug: product.slug, name: product.name, options, tax },
      quantity: Math.min(quantity, stock - there),
      image: thumbs[id] ?? "",
      seen: { price: String(price), currency },
      own: product.variants.find((each) => each.id === id) ?? { price: String(price) },
    });
    setAdded(id);
    return undefined;
  };

  return (
    <>
      <ProductPage
        product={shown}
        trail={trail}
        reviewsHref={product.reviews > 0 ? "#reviews" : null}
        delivery={delivery}
        currency={currency}
        onAdd={onAdd}
        onNotify={({ variant, email }) => tellWhenBack(variant.id, email)}
      />
      {failed && (
        <p
          role="status"
          className="mx-auto mb-8 flex max-w-6xl flex-wrap items-center gap-3 px-4 text-muted-foreground"
        >
          {articleWords.noAnswer}
          <Button size="sm" variant="outline" onClick={ask}>
            {articleWords.again}
          </Button>
        </p>
      )}
    </>
  );
}
