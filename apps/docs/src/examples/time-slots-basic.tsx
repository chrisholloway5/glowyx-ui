import { Field, FieldDescription, FieldLabel, TimeSlots } from "glowyx-ui";

// Your server sends the free times as moments.
const free = [
  "2026-12-28T09:30:00Z",
  "2026-12-28T10:15:00Z",
  "2026-12-28T11:00:00Z",
  "2026-12-28T13:30:00Z",
  "2026-12-28T14:15:00Z",
  "2026-12-28T16:00:00Z",
];

export default function TimeSlotsBasic() {
  return (
    <Field name="start" className="w-full max-w-sm">
      <FieldLabel>Eye test on Monday 28 December</FieldLabel>
      <TimeSlots
        date="2026-12-28"
        slots={free}
        timeZone="Europe/London"
        locale="en-GB"
        defaultValue="2026-12-28T11:00:00Z"
      />
      <FieldDescription>It takes about 40 minutes.</FieldDescription>
    </Field>
  );
}
