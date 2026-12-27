import { Section, SectionHeader, type SectionProps, SectionTitle } from "glowyx-ui";
import type { ReactNode } from "react";
import { text } from "./food-order-tracking-data";
import { FoodTrackingView, type FoodTrackingViewProps } from "./food-order-tracking-view";

export interface FoodOrderTrackingProps
  extends Omit<SectionProps, "title" | "children" | "headingLevel">,
    Omit<FoodTrackingViewProps, "headingLevel"> {
  title?: ReactNode;
  /** That of the title. What stands below is one level lower. */
  headingLevel?: 1 | 2 | 3 | 4;
}

/** A meal that is cooked and brought: when it comes in the largest letters, how far it is, and whom to ask. */
export function FoodOrderTracking({
  title = text.title,
  order,
  status,
  onRefresh,
  every,
  at,
  timeZone,
  map,
  plan,
  helps,
  phone,
  menuHref,
  onRate,
  onMissing,
  currency,
  locale,
  labels,
  headingLevel = 1,
  ...props
}: FoodOrderTrackingProps) {
  return (
    <Section headingLevel={headingLevel} spacing="sm" {...props}>
      <SectionHeader className="mb-4">
        <SectionTitle size="sm" className="font-medium text-base/6 text-muted-foreground">
          {title}
        </SectionTitle>
      </SectionHeader>
      <FoodTrackingView
        {...{ order, status, onRefresh, every, at, timeZone, map, plan, helps, phone, menuHref }}
        {...{ onRate, onMissing, currency, locale, labels, headingLevel }}
      />
    </Section>
  );
}
