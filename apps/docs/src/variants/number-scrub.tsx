import { Field, FieldLabel, NumberFieldCompact, NumberScrub } from "glowyx-ui";
import { MoveHorizontalIcon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/number-scrub.ts";

export default function NumberScrubVariant({
  size,
  variant,
  handle,
  state,
}: CombinationOf<typeof item>) {
  const field = (
    <NumberFieldCompact
      label={handle === "label above" ? undefined : "Width"}
      handle={handle === "letter" ? "W" : handle === "icon" ? <MoveHorizontalIcon /> : undefined}
      unit="px"
      size={size}
      variant={variant}
      defaultValue={320}
      locale="en-US"
      mixed={state === "mixed"}
      aria-invalid={state === "invalid" || undefined}
      disabled={state === "disabled"}
      className="w-28"
    />
  );
  if (handle !== "label above") return field;
  return (
    <Field disabled={state === "disabled"}>
      <FieldLabel>
        <NumberScrub>Width</NumberScrub>
      </FieldLabel>
      {field}
    </Field>
  );
}
