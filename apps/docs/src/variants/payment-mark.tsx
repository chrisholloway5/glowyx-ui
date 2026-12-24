import { PaymentMark } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type paymentMark from "../content/items/payment-mark.ts";

export default function PaymentMarkVariant({
  kind,
  variant,
  size,
}: CombinationOf<typeof paymentMark>) {
  return <PaymentMark kind={kind} variant={variant} size={size} label={kind} />;
}
