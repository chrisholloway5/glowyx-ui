"use client";

import { AppointmentPicker, addDays, toInstant, useToday } from "glowyx-ui";

const zone = "Europe/London";

export default function AppointmentPickerFixed() {
  const today = useToday({ timeZone: zone });
  const at = (days: number, time: string, note: string) => ({
    start: toInstant(`${addDays(today ?? "2026-12-26", days)}T${time}`, zone),
    note,
  });
  return (
    <AppointmentPicker
      aria-label="First lesson"
      layout="stacked"
      locale="en-GB"
      timeZone={zone}
      duration={50}
      // null while you don't have them yet.
      slots={
        today
          ? [
              at(2, "10:00", "with Ines"),
              at(2, "17:30", "with Daniel"),
              at(3, "09:00", "with Ines"),
              at(5, "11:00", "with Mina"),
              at(9, "10:00", "with Ines"),
              at(9, "14:15", "with Mina"),
              at(9, "17:30", "with Daniel"),
            ]
          : null
      }
    />
  );
}
