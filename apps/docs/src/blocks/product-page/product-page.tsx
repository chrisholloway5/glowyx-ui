import { type BreadcrumbsEntry, BreadcrumbsTrail, Section, type SectionProps } from "glowyx-ui";
import type { ReactNode } from "react";
import { ProductPageBuy, type ProductPageBuyProps } from "./product-page-buy";
import { labels as ourLabels, trail as ourTrail } from "./product-page-data";

export interface ProductPageProps
  extends Omit<SectionProps, "title" | "children">,
    Omit<ProductPageBuyProps, "children"> {
  /** The way to this page. `null` leaves it out. */
  trail?: readonly BreadcrumbsEntry[] | null;
  /** What stands below over the full width, such as Product Details. `useBuyBox` tells it what is chosen. */
  children?: ReactNode;
}

/** One product with its pictures, its choices, the day it arrives and the way into the cart. */
export function ProductPage({
  trail = ourTrail,
  headingLevel = 1,
  // What the part in the browser takes. It has the samples by itself, so they aren't sent twice.
  product,
  reviewsHref,
  note,
  guide,
  delivery,
  now,
  timeZone,
  promises,
  address,
  search,
  most,
  successor,
  onAdd,
  onNotify,
  currency,
  locale,
  labels,
  children,
  ...props
}: ProductPageProps) {
  return (
    <Section headingLevel={headingLevel} spacing="sm" {...props}>
      {trail && trail.length > 0 && (
        <BreadcrumbsTrail
          items={trail}
          aria-label={labels?.trail ?? ourLabels.trail}
          // Below 640px only this link is there.
          backLabel={(labels?.back ?? ourLabels.back)(trail.at(-2)?.label ?? "")}
          className="mb-6"
        />
      )}
      <ProductPageBuy
        {...{ product, reviewsHref, note, guide, delivery, now, timeZone, promises }}
        {...{ address, search, most, successor, onAdd, onNotify, currency, locale, labels }}
      >
        {children}
      </ProductPageBuy>
    </Section>
  );
}
