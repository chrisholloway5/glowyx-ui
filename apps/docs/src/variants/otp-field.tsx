import { OTPField } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type otpField from "../content/items/otp-field.ts";

export default function OTPFieldVariant({
  variant,
  size,
  length,
  groups,
  state,
}: CombinationOf<typeof otpField>) {
  return (
    <OTPField
      aria-label="Code"
      variant={variant}
      size={size}
      length={length}
      groups={groups === "halves" ? [length / 2, length / 2] : undefined}
      defaultValue={state === "empty" ? "" : "482915"}
      disabled={state === "disabled"}
      mask={state === "masked"}
      aria-invalid={state === "invalid" || undefined}
    />
  );
}
