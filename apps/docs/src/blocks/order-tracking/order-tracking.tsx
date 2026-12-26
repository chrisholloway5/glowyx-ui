import { Section, type SectionProps } from "glowyx-ui";
import { OrderTrackingView, type OrderTrackingViewProps } from "./order-tracking-view";

export interface OrderTrackingProps
  extends Omit<SectionProps, "title" | "children" | "headingLevel">,
    OrderTrackingViewProps {}

/** Where a parcel is, for everybody who has the link, and all about it for the one whose it is. */
export function OrderTracking({
  headingLevel = 1,
  // What the part in the browser takes. It has the samples by itself, so they aren't sent twice.
  order,
  parcel,
  onFind,
  onRefresh,
  refreshEvery,
  title,
  description,
  problems,
  timeZone,
  locale,
  labels,
  map,
  ...props
}: OrderTrackingProps) {
  return (
    <Section headingLevel={headingLevel} spacing="sm" {...props}>
      <OrderTrackingView
        {...{ order, parcel, onFind, onRefresh, refreshEvery, title, description, problems }}
        {...{ timeZone, locale, labels, map, headingLevel }}
      />
    </Section>
  );
}
