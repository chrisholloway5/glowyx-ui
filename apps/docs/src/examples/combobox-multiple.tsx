"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  Field,
  FieldDescription,
  FieldLabel,
} from "glowyx-ui";
import { useState } from "react";

const fruits = ["Apple", "Apricot", "Banana", "Cherry", "Plum"];

export default function ComboboxMultiple() {
  const [chosen, setChosen] = useState(["Apple", "Cherry"]);
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Fruits</FieldLabel>
      <Combobox items={fruits} multiple value={chosen} onValueChange={setChosen}>
        <ComboboxInput placeholder={chosen.length > 0 ? `${chosen.length} chosen` : "e.g. Apple"} />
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
      <FieldDescription>
        {chosen.length > 0 ? `Chosen: ${chosen.join(", ")}.` : "Nothing chosen yet."}
      </FieldDescription>
    </Field>
  );
}
