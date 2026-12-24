// A date in a form, one that runs right to left, and a button at the end of a narrow page.
import {
  DatePicker,
  DatePickerContent,
  DatePickerField,
  DatePickerTrigger,
  Field,
  FieldLabel,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const settings = { locale: "en-GB", timeZone: "UTC" } as const;

function Page() {
  const [sent, setSent] = useState("");
  return (
    <main>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSent(String(new FormData(event.currentTarget).get("day")));
        }}
      >
        <button type="submit">Save</button>
        <Field data-testid="day" style={{ width: 240 }}>
          <FieldLabel>Day</FieldLabel>
          <DatePicker {...settings} name="day" defaultValue="2026-12-10">
            <DatePickerField />
            <DatePickerContent />
          </DatePicker>
        </Field>
      </form>
      <output>{sent}</output>
      <div dir="rtl">
        <Field data-testid="rtl" style={{ width: 240 }}>
          <FieldLabel>Rtl</FieldLabel>
          <DatePicker {...settings} defaultValue="2026-12-24">
            <DatePickerField />
            <DatePickerContent />
          </DatePicker>
        </Field>
      </div>
      <Field data-testid="end" style={{ width: 150, marginInlineStart: "auto" }}>
        <FieldLabel>End</FieldLabel>
        <DatePicker {...settings} needsConfirm defaultValue="2026-12-24">
          <DatePickerTrigger />
          <DatePickerContent />
        </DatePicker>
      </Field>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
