// A date in a form, a date and a time in a narrow box, and dates and times that run both ways.
import { DateField, Field, FieldLabel, TimeField } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const [sent, setSent] = useState("");
  const [dateTime, setDateTime] = useState<string | null>("2026-12-24T14:30");
  return (
    <main>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSent(String(new FormData(event.currentTarget).get("day")));
        }}
      >
        <Field name="day" data-testid="day">
          <FieldLabel>Day</FieldLabel>
          <DateField locale="en-GB" />
        </Field>
        <button type="submit">Save</button>
      </form>
      <output>{sent}</output>
      <div style={{ width: 170 }}>
        <DateField
          aria-label="Narrow"
          locale="en-US"
          granularity="minute"
          value={dateTime}
          onValueChange={setDateTime}
          data-testid="narrow"
        />
      </div>
      <div dir="rtl">
        <DateField aria-label="Arabic" locale="ar-EG" defaultValue="2026-12-24" data-testid="ar" />
        <TimeField aria-label="Hebrew" locale="he-IL" defaultValue="14:30" data-testid="he" />
      </div>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
