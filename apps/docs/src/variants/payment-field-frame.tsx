import { PaymentFieldFrame, PaymentFieldRow } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type paymentFieldFrame from "../content/items/payment-field-frame.ts";

export default function PaymentFieldFrameVariant({
  variant,
  size,
  joined,
  state,
}: CombinationOf<typeof paymentFieldFrame>) {
  const number = (
    <PaymentFieldFrame
      label="Card number"
      variant={variant}
      size={size}
      focused={state === "focused"}
      complete={state === "complete" || undefined}
      invalid={state === "invalid"}
      disabled={state === "disabled"}
      loading={state === "loading"}
      className={joined === "single" ? "w-56 max-w-full" : undefined}
    >
      <span className="block truncate">4242 4242 4242 4242</span>
    </PaymentFieldFrame>
  );
  if (joined === "single") return number;
  return (
    <div className="w-md max-w-full">
      <PaymentFieldRow label="Card details" variant={variant} size={size}>
        {number}
        <PaymentFieldFrame label="Expiry date">
          <span className="block">12 / 30</span>
        </PaymentFieldFrame>
        <PaymentFieldFrame label="Security code">
          <span className="block">123</span>
        </PaymentFieldFrame>
      </PaymentFieldRow>
    </div>
  );
}
