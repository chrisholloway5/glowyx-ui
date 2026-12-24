import { PhoneInput } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type phoneInput from "../content/items/phone-input.ts";

export default function PhoneInputVariant({
  size,
  variant,
  countryDisplay,
  state,
}: CombinationOf<typeof phoneInput>) {
  return (
    <PhoneInput
      aria-label="Phone"
      placeholder="Phone"
      locale="en"
      defaultCountry="GB"
      size={size}
      variant={variant}
      countryDisplay={countryDisplay}
      defaultValue={state === "default" ? "" : "+447700900123"}
      aria-invalid={state === "invalid" || undefined}
      disabled={state === "disabled"}
      readOnly={state === "read-only"}
      className="w-64"
    />
  );
}
