"use client";

import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  AutocompleteStatus,
  Field,
  FieldLabel,
  useAsyncOptions,
} from "glowyx-ui";

const streets = ["Mill Lane", "Mill Road", "Millbrook Close", "Milton Street", "Station Road"];

// Stands in for your server. In an app this is a fetch, which takes the signal.
async function findStreets({ query }: { query: string }) {
  await new Promise((resolve) => setTimeout(resolve, 700));
  return { items: streets.filter((street) => street.toLowerCase().includes(query.toLowerCase())) };
}

export default function AutocompleteRemote() {
  const { items, status, query, setQuery, onOpenChange, statusText } = useAsyncOptions({
    load: findStreets,
    minLength: 2,
  });

  return (
    <Field name="street" className="w-full max-w-sm">
      <FieldLabel>Street</FieldLabel>
      <Autocomplete
        items={items}
        filter={null}
        value={query}
        onValueChange={setQuery}
        onOpenChange={onOpenChange}
      >
        <AutocompleteInput placeholder="e.g. Mill Lane" loading={status === "loading"} />
        <AutocompleteStatus className="min-h-5">{statusText}</AutocompleteStatus>
        <AutocompleteContent>
          <AutocompleteList>
            {(street: string) => (
              <AutocompleteItem key={street} value={street} highlightMatch>
                {street}
              </AutocompleteItem>
            )}
          </AutocompleteList>
        </AutocompleteContent>
      </Autocomplete>
    </Field>
  );
}
