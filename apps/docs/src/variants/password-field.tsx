import { PasswordField } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type passwordField from "../content/items/password-field.ts";

export default function PasswordFieldVariant({
  size,
  variant,
  state,
}: CombinationOf<typeof passwordField>) {
  return (
    <PasswordField
      aria-label="Password"
      size={size}
      variant={variant}
      defaultValue="plum-tart-l1O0"
      defaultRevealed={state === "revealed"}
      aria-invalid={state === "invalid" || undefined}
      disabled={state === "disabled"}
      readOnly={state === "read-only"}
      className="w-56"
    />
  );
}
