import { Section, type SectionProps, SectionTitle } from "glowyx-ui";
import type { ReactNode } from "react";
import { ProductReviewsBrowse, type ProductReviewsBrowseProps } from "./product-reviews-browse";
import { text } from "./product-reviews-data";

export interface ProductReviewsProps
  extends Omit<SectionProps, "title" | "children">,
    ProductReviewsBrowseProps {
  title?: ReactNode;
}

/** What buyers say of a product: the spread of stars, their pictures, and the reviews to narrow down. */
export function ProductReviews({
  title = text.title,
  headingLevel = 2,
  // What the part in the browser takes. It has the samples by itself, so they aren't sent twice.
  look,
  distribution,
  reviews,
  source,
  removed,
  fit,
  topics,
  sameAs,
  write,
  step,
  onVote,
  locale,
  labels,
  ...props
}: ProductReviewsProps) {
  return (
    <Section headingLevel={headingLevel} {...props}>
      <SectionTitle size="sm" className="mb-8 @2xl:mb-10">
        {title}
      </SectionTitle>
      <ProductReviewsBrowse
        {...{ look, distribution, reviews, source, removed, fit, topics, sameAs, write, step }}
        {...{ onVote, locale, labels, headingLevel }}
      />
    </Section>
  );
}
