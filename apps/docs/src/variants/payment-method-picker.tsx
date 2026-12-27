import {
  PaymentMark,
  PaymentMethod,
  type PaymentMethodOwnProps,
  PaymentMethodPanel,
  PaymentMethodPicker,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type paymentMethodPicker from "../content/items/payment-method-picker.ts";

type State = CombinationOf<typeof paymentMethodPicker>["state"];

const states: Record<State, Partial<PaymentMethodOwnProps>> = {
  default: {},
  "chosen and open": {
    children: <PaymentMethodPanel>We ask your bank for it in three days.</PaymentMethodPanel>,
  },
  expired: { status: "expired" },
  declined: { status: "declined", message: "Your bank said no. Use another card." },
  disabled: { disabled: true, reason: "For orders up to €500" },
  "one method": {},
};

export default function PaymentMethodPickerVariant({
  state,
  size,
  variant,
}: CombinationOf<typeof paymentMethodPicker>) {
  const mark = size === "sm" ? "sm" : "md";
  return (
    <PaymentMethodPicker
      size={size}
      variant={variant}
      defaultValue={state === "chosen and open" ? "saved" : null}
      className="w-80 max-w-full"
      currency="EUR"
      locale="en-IE"
    >
      <PaymentMethod
        value="saved"
        title="Northern Card"
        detail="Ends in 4242"
        mark={<PaymentMark initials="NC" size={mark} />}
        {...states[state]}
      />
      {state !== "one method" && (
        <PaymentMethod
          value="cash"
          title="Cash"
          fee="1.50"
          mark={<PaymentMark kind="cash" size={mark} />}
        />
      )}
    </PaymentMethodPicker>
  );
}
