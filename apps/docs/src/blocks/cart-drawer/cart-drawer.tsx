import {
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { text } from "./cart-drawer-data";
import { CartDrawerGoods, type CartDrawerGoodsProps } from "./cart-drawer-goods";

export interface CartDrawerProps
  extends Omit<SectionProps, "title" | "children">,
    Omit<CartDrawerGoodsProps, "children"> {
  title?: ReactNode;
  description?: ReactNode;
}

/** Goods that go into a cart beside the page. In a shop the button stands in the header. */
export function CartDrawer({
  title = text.title,
  description = text.description,
  headingLevel = 2,
  // What the part in the browser takes. It has the samples by itself, so they aren't sent twice.
  look,
  goods,
  items,
  openOnAdd,
  cart,
  freeFrom,
  checkout,
  whole,
  currency,
  locale,
  labels,
  ...props
}: CartDrawerProps) {
  return (
    <Section headingLevel={headingLevel} {...props}>
      <CartDrawerGoods
        headingLevel={headingLevel}
        {...{ look, goods, items, openOnAdd, cart, freeFrom, checkout, whole }}
        {...{ currency, locale, labels }}
      >
        <SectionHeader className="mb-0">
          <SectionTitle size="sm">{title}</SectionTitle>
          {description && <SectionDescription>{description}</SectionDescription>}
        </SectionHeader>
      </CartDrawerGoods>
    </Section>
  );
}
