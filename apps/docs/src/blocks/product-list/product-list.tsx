import {
  type BreadcrumbsEntry,
  BreadcrumbsTrail,
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { ProductListBrowse, type ProductListBrowseProps } from "./product-list-browse";
import { labels as ourLabels, trail as ourTrail, text } from "./product-list-data";

export interface ProductListProps
  extends Omit<SectionProps, "title" | "children">,
    ProductListBrowseProps {
  /** The way to this page. `null` leaves it out. */
  trail?: readonly BreadcrumbsEntry[] | null;
  title?: ReactNode;
  description?: ReactNode;
}

/** A department of a shop: filters with the number behind each, an order, and more by a press. */
export function ProductList({
  trail = ourTrail,
  title = text.title,
  description = text.description,
  headingLevel = 2,
  // What the part in the browser takes. It has the samples by itself, so they aren't sent twice.
  look,
  filters,
  products,
  departments,
  options,
  stars,
  path,
  step,
  search,
  newSince,
  currency,
  locale,
  labels,
  ...props
}: ProductListProps) {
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
      <SectionHeader className="mb-8">
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      <ProductListBrowse
        headingLevel={headingLevel}
        {...{ look, filters, products, departments, options, stars, path, step }}
        {...{ search, newSince, currency, locale, labels }}
      />
    </Section>
  );
}
