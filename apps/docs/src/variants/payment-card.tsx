import { PaymentCard } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type card from "../content/items/payment-card.ts";

export default function PaymentCardVariant({
  variant,
  size,
  orientation,
  state,
}: CombinationOf<typeof card>) {
  return (
    <PaymentCard
      variant={variant}
      size={size}
      orientation={orientation}
      status={state === "back" ? "active" : state}
      side={state === "back" ? "back" : "front"}
      issuer="Fjord Bank"
      last4="4242"
      name="Mara Klein"
      expires="2099-04"
      backText="Lost? Write to us."
    />
  );
}
