import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  NumberField,
  QuantityStepper,
} from "glowyx-ui";
import { useState } from "react";

const goods = ["Olive soap", "Soap dish", "Yard broom"];

/** Fields whose owner keeps what stands in them, and shows it. */
export function Fields() {
  const [query, setQuery] = useState("");
  const [cups, setCups] = useState(1);
  const [most, setMost] = useState<number | null>(null);
  return (
    <main style={{ display: "grid", gap: 24, padding: 20, width: 320 }}>
      <Autocomplete items={goods} value={query} onValueChange={setQuery}>
        <AutocompleteInput aria-label="Search" type="search" />
        <AutocompleteContent>
          <AutocompleteList>
            {(name: string) => (
              <AutocompleteItem key={name} value={name}>
                {name}
              </AutocompleteItem>
            )}
          </AutocompleteList>
        </AutocompleteContent>
      </Autocomplete>
      <QuantityStepper itemName="Cup" max={99} value={cups} onValueChange={setCups} />
      <NumberField aria-label="Most" value={most} max={500} onValueChange={setMost} />
      <output id="most">{most}</output>
      <output id="known">{`${cups} of "${query}"`}</output>
    </main>
  );
}
