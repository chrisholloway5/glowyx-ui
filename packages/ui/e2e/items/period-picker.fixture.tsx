// A report's period, and below it what a query would get.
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
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
