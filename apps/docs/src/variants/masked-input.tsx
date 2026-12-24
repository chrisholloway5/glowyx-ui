import { MaskedInput } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/masked-input.ts";

export default function MaskedInputVariant({
  size,
  variant,
  guide,
  state,
}: CombinationOf<typeof item>) {
  return (
    <MaskedInput
      aria-label="Registration number"
      mask="aa00 aaa"
      size={size}
      variant={variant}
      guide={guide}
      defaultValue={state === "default" ? "" : state === "complete" ? "AB12CDE" : "AB12"}
      aria-invalid={state === "invalid" || undefined}
      disabled={state === "disabled"}
      readOnly={state === "read-only"}
      className="w-44"
    />
  );
}
