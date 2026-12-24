import {
  DirectionProvider,
  MultiSelect,
  MultiSelectContent,
  MultiSelectField,
  MultiSelectList,
  MultiSelectSelectAll,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const cities = ["Berlin", "Paris", "Rome", "Oslo", "Madrid", "Lisbon", "Vienna", "Warsaw"];
const rows = Array.from({ length: 5000 }, (_, index) => `Row ${index + 1}`);

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ padding: 16 }}>
    <div data-testid="row" style={{ width: 420 }}>
      <MultiSelect items={cities} defaultValue={cities.slice(0, 6)}>
        <MultiSelectField aria-label="One row" maxChips="auto" />
        <MultiSelectContent />
      </MultiSelect>
    </div>
    <div data-testid="rtl" dir="rtl" style={{ width: 420 }}>
      <DirectionProvider direction="rtl">
        <MultiSelect items={cities} defaultValue={cities.slice(0, 6)}>
          <MultiSelectField aria-label="From the right" maxChips="auto" />
          <MultiSelectContent />
        </MultiSelect>
      </DirectionProvider>
    </div>
    <div data-testid="grows" style={{ width: 260 }}>
      <MultiSelect items={cities} defaultValue={["Berlin", "Paris"]}>
        <MultiSelectField aria-label="Grows" />
        <MultiSelectContent />
      </MultiSelect>
    </div>
    <div data-testid="many" style={{ width: 260 }}>
      <MultiSelect items={rows} virtualized>
        <MultiSelectField aria-label="Many" />
        <MultiSelectContent />
      </MultiSelect>
    </div>
    <div data-testid="all" style={{ width: 260 }}>
      <MultiSelect items={rows} virtualized>
        <MultiSelectField aria-label="All of many" display="count" />
        <MultiSelectContent>
          <MultiSelectSelectAll />
          <MultiSelectList />
        </MultiSelectContent>
      </MultiSelect>
    </div>
  </div>,
);
