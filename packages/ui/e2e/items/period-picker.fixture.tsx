// A report's period below what a query would get, and one that has all in one line.
import {
  PeriodPicker,
  PeriodPickerContent,
  PeriodPickerTrigger,
  type PeriodPickerValue,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const [value, setValue] = useState<PeriodPickerValue>({
    start: "2026-11-02",
    end: "2026-11-08",
  });
  return (
    <main>
      <output>{JSON.stringify(value)}</output>
      <PeriodPicker locale="en-GB" timeZone="UTC" value={value} onValueChange={setValue}>
        <PeriodPickerTrigger layout="two-lines" />
        <PeriodPickerContent />
      </PeriodPicker>
      <PeriodPicker
        locale="en-GB"
        timeZone="UTC"
        now="2026-12-24T12:00Z"
        value={{ preset: "last-30-days", compare: "previous-period" }}
      >
        <PeriodPickerTrigger aria-label="Dashboard" size="sm" />
        <PeriodPickerContent />
      </PeriodPicker>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
