import { TaxIdField, type TaxIdFieldProps } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type taxIdField from "../content/items/tax-id-field.ts";

const whole = "ATU12345678";
const states: Record<CombinationOf<typeof taxIdField>["state"], Partial<TaxIdFieldProps>> = {
  empty: {},
  checking: { defaultValue: whole, pending: true },
  registered: { defaultValue: whole, result: { status: "valid", name: "Lindner Holzbau GmbH" } },
  "wrong shape": { defaultValue: "ATU1234" },
  "not registered": { defaultValue: whole, result: { status: "invalid" } },
  "cannot be checked": { defaultValue: whole, result: { status: "unavailable" } },
  disabled: { defaultValue: whole, disabled: true },
};

export default function TaxIdFieldVariant({
  size,
  variant,
  state,
}: CombinationOf<typeof taxIdField>) {
  return (
    <TaxIdField
      aria-label="VAT number"
      country="AT"
      size={size}
      variant={variant}
      className="w-60"
      {...states[state]}
    />
  );
}
