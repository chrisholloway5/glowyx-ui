import { MonthPicker, MonthPickerContent, MonthPickerField, MonthPickerTrigger } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ display: "grid", gap: 20, padding: 20, width: 280 }}>
    <MonthPicker locale="en-GB" defaultValue="2026-05">
      <MonthPickerField aria-label="Month" />
      <MonthPickerContent />
    </MonthPicker>
    <MonthPicker locale="en-GB" range defaultValue={{ start: "2026-02", end: "2026-04" }}>
      <MonthPickerTrigger aria-label="Season" />
      <MonthPickerContent />
    </MonthPicker>
  </div>,
);
