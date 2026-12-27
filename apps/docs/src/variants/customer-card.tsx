import { CustomerCard, CustomerCardSection } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/customer-card.ts";

export default function CustomerCardVariant({ size, tone }: CombinationOf<typeof entry>) {
  return (
    <CustomerCard name="Ana Ruiz" notice="Payment overdue" tone={tone} size={size} locale="en-US">
      <CustomerCardSection title="Open cases" count={1}>
        <p>Invoice for April is wrong</p>
      </CustomerCardSection>
    </CustomerCard>
  );
}
