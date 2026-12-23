"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  Field,
  FieldLabel,
} from "glowyx-ui";

const fruits = ["Apple", "Apricot", "Banana", "Cherry", "Plum"];

export default function ComboboxBasic() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Fruit</FieldLabel>
      <Combobox items={fruits}>
        <ComboboxInput placeholder="e.g. Apple" />
        <ComboboxContent>
          <ComboboxEmpty>No fruit found.</ComboboxEmpty>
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
