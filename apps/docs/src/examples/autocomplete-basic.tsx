"use client";

import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  Field,
  FieldDescription,
  FieldLabel,
} from "glowyx-ui";

const cities = ["Bergen", "Berlin", "Bern", "Bristol", "Lisbon", "München", "Oslo", "Porto"];

export default function AutocompleteBasic() {
  return (
    <Field name="city" className="w-full max-w-sm">
      <FieldLabel>City</FieldLabel>
      <Autocomplete items={cities}>
        <AutocompleteInput placeholder="e.g. Bergen" />
        <AutocompleteContent>
          <AutocompleteList>
            {(city: string) => (
              <AutocompleteItem key={city} value={city} highlightMatch>
                {city}
              </AutocompleteItem>
            )}
          </AutocompleteList>
        </AutocompleteContent>
      </Autocomplete>
      <FieldDescription>Any city will do, also one that isn't suggested.</FieldDescription>
    </Field>
  );
}
