import { DateTextInput } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/date-text-input.ts";

export default function DateTextInputVariant({ variant, size, state }: CombinationOf<typeof item>) {
  return (
    <DateTextInput
      aria-label="Due date"
      locale="en-GB"
      variant={variant}
      size={size}
      defaultValue={state === "default" ? null : "2027-03-18"}
      disabled={state === "disabled"}
      readOnly={state === "read-only"}
      invalid={state === "invalid"}
      className="w-56"
    />
  );
}
