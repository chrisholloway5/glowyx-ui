import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const cities = ["Bergen", "Berlin", "Bern", "Lisbon", "Oslo"];

function City({ label, mode }: { label: string; mode?: "both" }) {
  return (
    <Autocomplete items={cities} mode={mode}>
      <AutocompleteInput aria-label={label} />
      <AutocompleteContent>
        <AutocompleteList>
          {(city: string) => (
            <AutocompleteItem key={city} value={city}>
              {city}
            </AutocompleteItem>
          )}
        </AutocompleteList>
      </AutocompleteContent>
    </Autocomplete>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <main
    style={{
      boxSizing: "border-box",
      display: "flex",
      flexDirection: "column",
      gap: 20,
      height: "100vh",
      padding: 20,
    }}
  >
    <City label="Plain" />
    <City label="Completes" mode="both" />
    <Autocomplete items={cities}>
      <AutocompleteInput aria-label="Search" type="search" showClear />
    </Autocomplete>
    <div style={{ marginTop: "auto" }}>
      <City label="Bottom" />
    </div>
  </main>,
);
