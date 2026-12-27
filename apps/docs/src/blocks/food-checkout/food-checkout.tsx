import {
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { text } from "./food-checkout-data";
import { FoodCheckoutDesk, type FoodCheckoutDeskProps } from "./food-checkout-desk";

export interface FoodCheckoutProps
  extends Omit<SectionProps, "title" | "children" | "headingLevel">,
    Omit<FoodCheckoutDeskProps, "headingLevel"> {
  title?: ReactNode;
  description?: ReactNode;
  /** That of the title. The parts of the order are one below. */
  headingLevel?: 1 | 2 | 3 | 4;
}

/** Where a kitchen brings the food, when, how it is paid, and what it comes to. What is known is set already. */
export function FoodCheckout({
  title = text.title,
  description = text.description,
  lines,
  menuHref,
  delivery,
  collection,
  hours,
  at,
  fees,
  tips,
  methods,
  notes,
  places,
  usual,
  phone,
  onOrder,
  keepAs,
  currency,
  locale,
  labels,
  headingLevel = 1,
  ...props
}: FoodCheckoutProps) {
  return (
    <Section headingLevel={headingLevel} {...props}>
      <SectionHeader className="mb-6">
        <SectionTitle>{title}</SectionTitle>
        {description && (
          <SectionDescription className="group-has-[[data-placed]]/section:hidden">
            {description}
          </SectionDescription>
        )}
      </SectionHeader>
      <FoodCheckoutDesk
        {...{ lines, menuHref, delivery, collection, hours, at, fees, tips, methods, notes }}
        {...{ places, usual, phone, onOrder, keepAs, currency, locale, labels, headingLevel }}
      />
    </Section>
  );
}
