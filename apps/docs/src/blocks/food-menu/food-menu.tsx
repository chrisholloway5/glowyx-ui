import {
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { FoodMenuBoard, type FoodMenuBoardProps } from "./food-menu-board";
import { text } from "./food-menu-data";

export interface FoodMenuProps
  extends Omit<SectionProps, "title" | "children" | "headingLevel">,
    Omit<FoodMenuBoardProps, "headingLevel"> {
  title?: ReactNode;
  description?: ReactNode;
  /** That of the title. The courses are one below, and their dishes two. */
  headingLevel?: 1 | 2 | 3 | 4;
}

/** A kitchen's menu to order from: its courses, a search, a filter for allergens, and the order beside it. */
export function FoodMenu({
  title = text.title,
  description = text.description,
  courses,
  last,
  lines,
  onLinesChange,
  onOrder,
  hours,
  at,
  delivery,
  collection,
  phone,
  most,
  allergens,
  diets,
  currency,
  locale,
  labels,
  headingLevel = 2,
  ...props
}: FoodMenuProps) {
  return (
    <Section headingLevel={headingLevel} {...props}>
      <SectionHeader className="mb-6">
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      <FoodMenuBoard
        {...{ courses, last, lines, onLinesChange, onOrder, hours, at, delivery, collection }}
        {...{ phone, most, allergens, diets, currency, locale, labels, headingLevel }}
      />
    </Section>
  );
}
