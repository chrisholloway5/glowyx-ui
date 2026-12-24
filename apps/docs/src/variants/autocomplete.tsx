import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type autocomplete from "../content/items/autocomplete.ts";

const cities = ["Bergen", "Berlin", "Lisbon"];

export default function AutocompleteVariant({
  variant,
  size,
  state,
}: CombinationOf<typeof autocomplete>) {
  return (
    <Autocomplete
      items={cities}
      defaultValue={state === "default" ? "" : "Berlin"}
      readOnly={state === "read-only"}
      disabled={state === "disabled"}
    >
      <AutocompleteInput
        aria-label="City"
        placeholder="e.g. Bergen"
        variant={variant}
        size={size}
        loading={state === "loading"}
        aria-invalid={state === "invalid" || undefined}
        showClear
        className="w-48"
      />
      <AutocompleteContent>
        <AutocompleteList>
          {cities.map((city) => (
            <AutocompleteItem key={city} value={city}>
              {city}
            </AutocompleteItem>
          ))}
        </AutocompleteList>
      </AutocompleteContent>
    </Autocomplete>
  );
}
