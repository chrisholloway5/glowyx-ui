import {
  Checkout,
  CheckoutSection,
  CheckoutSectionContent,
  CheckoutSectionContinue,
  CheckoutSectionSummary,
  CheckoutSectionTitle,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type checkoutSection from "../content/items/checkout-section.ts";

export default function CheckoutSectionVariant({
  flow,
  numbered,
  state,
}: CombinationOf<typeof checkoutSection>) {
  return (
    <Checkout
      className="w-72 max-w-full"
      flow={flow}
      numbered={numbered === "numbered"}
      value={state === "open" ? "delivery" : null}
      completed={state === "done" ? ["delivery"] : []}
    >
      <CheckoutSection value="delivery" status={state === "error" ? "error" : undefined}>
        <CheckoutSectionTitle headingLevel={3}>Delivery</CheckoutSectionTitle>
        <CheckoutSectionSummary>4 Mill Lane, Cork</CheckoutSectionSummary>
        <CheckoutSectionContent>
          <p className="text-muted-foreground text-sm">Tomorrow between 9:00 and 12:00</p>
          <CheckoutSectionContinue size="sm" />
        </CheckoutSectionContent>
      </CheckoutSection>
    </Checkout>
  );
}
