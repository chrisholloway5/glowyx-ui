"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  Field,
  FieldLabel,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/combobox.ts";

const fruits = ["Apple", "Banana", "Cherry"];

export default function ComboboxVariant({ size, value, state }: CombinationOf<typeof item>) {
  return (
    <Field invalid={state === "invalid"} disabled={state === "disabled"} className="w-56">
      <FieldLabel>Fruit</FieldLabel>
      <Combobox items={fruits} defaultValue={value === "chosen" ? "Apple" : null}>
        <ComboboxInput size={size} showClear={value === "chosen"} placeholder="e.g. Apple" />
        <ComboboxContent>
          <ComboboxList>
            {(fruit: string) => (
              <ComboboxItem key={fruit} value={fruit}>
                {fruit}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  );
}
