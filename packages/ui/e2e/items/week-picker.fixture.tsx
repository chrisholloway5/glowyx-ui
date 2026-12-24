import { WeekCalendar, WeekPicker, WeekPickerContent, WeekPickerTrigger } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ display: "grid", gap: 40, padding: 16 }}>
    <WeekCalendar aria-label="Alone" locale="en-GB" today="2026-12-24" defaultMonth="2026-12" />
    <WeekPicker locale="en-GB" today="2026-12-24" defaultValue="2026-W52">
      <WeekPickerTrigger aria-label="Behind a button" />
      <WeekPickerContent />
    </WeekPicker>
  </main>,
);
