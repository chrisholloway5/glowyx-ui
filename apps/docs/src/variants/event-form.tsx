import { EventForm } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/event-form.ts";

const calendars = [
  { id: "work", label: "Work", tone: "info" },
  { id: "home", label: "Home", tone: "success" },
] as const;

const known = {
  id: "choir",
  title: "Choir practice",
  start: "2026-12-24T19:00",
  end: "2026-12-24T20:30",
  calendarId: "home",
  place: "Old Town Hall",
  reminders: [30],
};

export default function EventFormVariant({ density, state }: CombinationOf<typeof item>) {
  const event = {
    new: { start: "2026-12-24T19:00" },
    editing: known,
    repeated: { ...known, rule: "FREQ=WEEKLY;BYDAY=TH" },
    "all-day": { ...known, start: "2026-12-24", end: "2026-12-26" },
    "read-only": { ...known, readOnly: true, notes: "Bring the blue book." },
  }[state];
  return (
    <EventForm
      className="w-90 max-w-full"
      locale="en-GB"
      density={density}
      event={event}
      calendars={calendars}
      onDelete={() => {}}
      onCancel={() => {}}
    />
  );
}
