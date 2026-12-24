import { CurrencyInput } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type currencyInput from "../content/items/currency-input.ts";

export default function CurrencyInputVariant({
  size,
  variant,
  sign,
  state,
}: CombinationOf<typeof currencyInput>) {
  return (
    <CurrencyInput
      aria-label="Amount"
      placeholder="0.00"
      locale="en-US"
      currency="EUR"
      currencies={sign === "select" ? ["EUR", "USD", "JPY"] : undefined}
      size={size}
      variant={variant}
      sign={sign === "select" ? undefined : sign}
      allowNegative={state === "negative"}
      defaultValue={state === "default" ? null : state === "negative" ? "-1234.50" : "1234.50"}
      aria-invalid={state === "invalid" || undefined}
      disabled={state === "disabled"}
      readOnly={state === "read-only"}
      className="w-56"
    />
  );
}
