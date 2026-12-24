// A stay in a form, and a report's period with presets at the end of the page.
import {
  DateRangePicker,
  DateRangePickerContent,
  DateRangePickerField,
  DateRangePickerTrigger,
  Field,
  FieldLabel,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const settings = { locale: "en-GB", timeZone: "UTC" } as const;
const december = { start: "2026-12-10", end: "2026-12-14" };

function Page() {
  const [sent, setSent] = useState("");
  return (
    <main>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          setSent(`${data.get("from")} ${data.get("to")}`);
        }}
      >
        <button type="submit">Save</button>
        <Field data-testid="stay" style={{ maxWidth: 300 }}>
          <FieldLabel>Stay</FieldLabel>
          <DateRangePicker {...settings} names={["from", "to"]} defaultValue={december}>
            <DateRangePickerField />
            <DateRangePickerContent />
          </DateRangePicker>
        </Field>
      </form>
      <output>{sent}</output>
      <Field data-testid="period" style={{ maxWidth: 260 }}>
        <FieldLabel>Period</FieldLabel>
        <DateRangePicker {...settings} defaultValue={december}>
          <DateRangePickerTrigger />
          <DateRangePickerContent presets />
        </DateRangePicker>
      </Field>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
