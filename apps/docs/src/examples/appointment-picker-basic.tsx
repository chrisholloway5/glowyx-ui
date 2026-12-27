"use client";

import { AppointmentPicker, availableSpans, type WeeklyHours } from "glowyx-ui";

const day = [
  { start: "09:00", end: "12:00" },
  { start: "13:30", end: "16:30" },
];
const hours: WeeklyHours = {
  timeZone: "Europe/London",
  week: { 1: day, 2: day, 3: day, 4: day, 5: [{ start: "09:00", end: "13:00" }] },
};

export default function AppointmentPickerBasic() {
  return (
    <AppointmentPicker
      aria-label="Eye test"
      locale="en-GB"
      // Your server does this, with the appointments that are taken as busy.
      getSlots={async (range) => {
        await new Promise((done) => setTimeout(done, 600));
        return availableSpans(hours, range, { duration: 45 });
      }}
    />
  );
}
