import { EventForm } from "glowyx-ui";

export default function EventFormReadOnly() {
  return (
    <EventForm
      className="max-w-sm"
      locale="en-GB"
      readOnly
      calendars={[{ id: "city", label: "City of Bern", tone: "warning" }]}
      event={{
        id: "market",
        title: "Christmas market",
        start: "2026-12-04",
        end: "2026-12-24",
        rule: "FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=4",
        calendarId: "city",
        place: "Minster Square",
        notes: "Closed on the first Monday.",
      }}
    />
  );
}
