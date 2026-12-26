// A date and time in a form, one with a choice of zones, and one with columns of hours and minutes.
import {
  DateField,
  DateTimePicker,
  DateTimePickerContent,
  DateTimePickerField,
  DateTimePickerTrigger,
  Field,
  FieldLabel,
} from "glowyx-ui";
import { type CSSProperties, useState } from "react";
import { createRoot } from "react-dom/client";

const settings = { locale: "en-GB", now: "2026-12-01T10:00:00Z" } as const;

function Page() {
  const [sent, setSent] = useState("");
  return (
    <main>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          setSent(`${data.get("start")} ${data.get("call")}`);
        }}
      >
        <button type="submit">Save</button>
        <Field data-testid="start" style={{ maxWidth: 280 }}>
          <FieldLabel>Start</FieldLabel>
          <DateTimePicker {...settings} name="start" defaultValue="2026-12-10T14:30">
            <DateTimePickerField />
            <DateTimePickerContent />
          </DateTimePicker>
        </Field>
        <Field data-testid="call" style={{ maxWidth: 280 }}>
          <FieldLabel>Call</FieldLabel>
          <DateTimePicker
            {...settings}
            name="call"
            defaultValue="2026-12-10T14:30:00Z"
            defaultTimeZone="Europe/London"
            showTimeZoneSelect
          >
            <DateTimePickerField />
            <DateTimePickerContent />
          </DateTimePicker>
        </Field>
      </form>
      <output>{sent}</output>
      <Field data-testid="end" style={{ maxWidth: 280 }}>
        <FieldLabel>End</FieldLabel>
        <DateTimePicker {...settings} step={5} needsConfirm defaultValue="2026-12-24T14:30">
          <DateTimePickerTrigger />
          <DateTimePickerContent />
        </DateTimePicker>
      </Field>
      {/* A page may set the height of its fields. */}
      <div
        data-testid="high"
        style={{ "--glowyx-control-md": "3.25rem", maxWidth: 280 } as CSSProperties}
      >
        <DateField aria-label="Day" locale="en-GB" />
        <DateTimePicker {...settings}>
          <DateTimePickerField aria-label="Day and time" />
          <DateTimePickerContent />
        </DateTimePicker>
      </div>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
