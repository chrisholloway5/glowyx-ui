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
  useAsyncOptions,
} from "glowyx-ui";

const towns = ["Bergen", "Berlin", "Bern", "Bristol", "Lisbon", "Oslo", "Porto", "Turin"];

// Stands in for your server. In an app this is a fetch, which takes the signal.
async function findTowns({ query }: { query: string }) {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return { items: towns.filter((town) => town.toLowerCase().includes(query.toLowerCase())) };
}

export default function UseAsyncOptionsBasic() {
  const { items, setQuery, onOpenChange, statusText } = useAsyncOptions({ load: findTowns });

  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Town</FieldLabel>
      <Combobox
        items={items}
        filter={null}
        onInputValueChange={setQuery}
        onOpenChange={onOpenChange}
      >
        <ComboboxInput placeholder="e.g. Bergen" />
        <ComboboxContent>
          <ComboboxEmpty>{statusText || "Loading"}</ComboboxEmpty>
          <ComboboxList>
            {(town: string) => (
              <ComboboxItem key={town} value={town}>
                {town}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <FieldDescription>The list loads when you open it, and again as you type.</FieldDescription>
    </Field>
  );
}
