import { Field, MultiSelect, MultiSelectContent, MultiSelectField } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/multi-select.ts";

const cities = ["Amsterdam", "Berlin", "Copenhagen", "Dublin", "Edinburgh"];

export default function MultiSelectVariant({
  size,
  variant,
  display,
  overflow,
  state,
}: CombinationOf<typeof item>) {
  return (
    <Field invalid={state === "invalid"} disabled={state === "disabled"} className="w-56">
      <MultiSelect
        items={cities}
        defaultValue={state === "default" ? [] : cities.slice(0, 3)}
        readOnly={state === "read-only"}
      >
        <MultiSelectField
          aria-label="Cities"
          placeholder="Cities"
          size={size}
          variant={variant}
          display={display}
          maxChips={overflow === "one row" ? "auto" : undefined}
        />
        <MultiSelectContent />
      </MultiSelect>
    </Field>
  );
}
