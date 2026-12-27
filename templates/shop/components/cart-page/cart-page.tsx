import { Section, type SectionProps } from "glowyx-ui";
import { CartPageGoods, type CartPageGoodsProps } from "./cart-page-goods";

export interface CartPageProps
  extends Omit<SectionProps, "title" | "children">,
    CartPageGoodsProps {}

/** The page of a cart: the goods with their quantities, what they come to, and the way to pay. */
export function CartPage({
  headingLevel = 2,
  // What the part in the browser takes. It has the samples by itself, so they aren't sent twice.
  look,
  title,
  note,
  items,
  saved,
  sampleCodes,
  cart,
  delivery,
  wraps,
  checkout,
  onward,
  payments,
  returns,
  currency,
  locale,
  labels,
  ...props
}: CartPageProps) {
  return (
    <Section headingLevel={headingLevel} spacing="sm" {...props}>
      <CartPageGoods
        headingLevel={headingLevel}
        {...{ look, title, note, items, saved, sampleCodes, cart, delivery, wraps }}
        {...{ checkout, onward, payments, returns, currency, locale, labels }}
      />
    </Section>
  );
}
