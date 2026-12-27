import { Section, SectionHeader, type SectionProps, SectionTitle } from "glowyx-ui";
import type { ReactNode } from "react";
import { text } from "./order-list-data";
import { OrderListView, type OrderListViewProps } from "./order-list-view";

export interface OrderListProps
  extends Omit<SectionProps, "title" | "children" | "headingLevel">,
    OrderListViewProps {
  title?: ReactNode;
}

/** All that somebody has ordered, led by how each order stands. */
export function OrderList({
  title = text.title,
  headingLevel = 1,
  // What the part in the browser takes. It has the samples by itself, so they aren't sent twice.
  orders,
  total,
  onFind,
  years,
  onAgain,
  links,
  path,
  shop,
  cart,
  step,
  returnDays,
  search,
  now,
  timeZone,
  locale,
  labels,
  ...props
}: OrderListProps) {
  return (
    <Section headingLevel={headingLevel} spacing="sm" {...props}>
      <div className="mx-auto max-w-4xl">
        <SectionHeader className="mb-6">
          <SectionTitle size="sm">{title}</SectionTitle>
        </SectionHeader>
        <OrderListView
          {...{ orders, total, onFind, years, onAgain, links, path, shop, cart, step }}
          {...{ returnDays, search, now, timeZone, locale, labels, headingLevel }}
        />
      </div>
    </Section>
  );
}
