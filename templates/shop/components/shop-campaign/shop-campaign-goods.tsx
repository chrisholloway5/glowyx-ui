"use client";

import {
  MoneyProvider,
  Price,
  ProductCard,
  ProductCardBody,
  ProductCardFooter,
  ProductCardMedia,
  ProductCardTitle,
  productPrice,
  ScrollRow,
  ScrollRowItem,
  ScrollRowViewport,
  ShopPicture,
  type ShopProduct,
} from "glowyx-ui";
import { labels as ourLabels } from "./shop-campaign-data";

export interface ShopCampaignGoodsProps {
  products: readonly ShopProduct[];
  path: string;
  currency: string;
  locale: string;
  headingLevel: 3 | 4 | 5 | 6;
  labels?: Partial<typeof ourLabels> | undefined;
}

/**
 * Some goods of a campaign, in a row. It runs in the browser and takes the words around a price from the
 * data file itself: they are functions, which a server can't hand over.
 */
export function ShopCampaignGoods({
  products,
  path,
  currency,
  locale,
  headingLevel,
  labels: ownLabels,
}: ShopCampaignGoodsProps) {
  const labels = { ...ourLabels, ...ownLabels };
  return (
    <MoneyProvider currency={currency} locale={locale}>
      <ScrollRow
        // The section around it is the landmark.
        role="group"
        label={labels.goods}
        previousLabel={labels.previous}
        nextLabel={labels.next}
        respondTo="container"
        itemWidth="max(7.5rem,calc((100% - 2rem)/3))"
        className="mt-8 border-border border-t pt-6"
      >
        <ScrollRowViewport>
          {products.map((product) => {
            const [picture] = product.pictures;
            const { value, was, from, isSoldOut } = productPrice(product);
            return (
              <ScrollRowItem key={product.id}>
                <ProductCard size="sm">
                  <ProductCardBody>
                    <ProductCardTitle headingLevel={headingLevel} href={`${path}${product.slug}`}>
                      {product.name}
                    </ProductCardTitle>
                  </ProductCardBody>
                  <ProductCardFooter>
                    {isSoldOut ? (
                      <p className="m-0 text-muted-foreground text-sm">{labels.soldOut}</p>
                    ) : (
                      <Price
                        value={value}
                        was={was}
                        from={from}
                        size="sm"
                        labels={{ from: labels.from, now: labels.now, was: labels.was }}
                      />
                    )}
                  </ProductCardFooter>
                  <ProductCardMedia ratio={1} dimmed={isSoldOut}>
                    {picture && (
                      <ShopPicture
                        picture={picture}
                        alt=""
                        loading="lazy"
                        className="aspect-auto size-full"
                      />
                    )}
                  </ProductCardMedia>
                </ProductCard>
              </ScrollRowItem>
            );
          })}
        </ScrollRowViewport>
      </ScrollRow>
    </MoneyProvider>
  );
}
