"use client";

import { AppointmentPicker, availableSpans, type WeeklyHours } from "glowyx-ui";
import { useState } from "react";

const day = [{ start: "10:00", end: "18:00" }];
const hours: WeeklyHours = {
  timeZone: "Europe/London",
  week: { 2: day, 3: day, 4: day, 5: day, 6: [{ start: "09:00", end: "13:00" }] },
};

export default function AppointmentPickerStrip() {
  const [isBooked, setIsBooked] = useState(false);
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <AppointmentPicker
        aria-label="Haircut with Noor"
        layout="strip"
        locale="en-GB"
        timeZone="Europe/London"
        readOnly={isBooked}
        getSlots={async (range) => availableSpans(hours, range, { duration: 30, step: 60 })}
        // Return your request's promise: the button turns until it is done.
        onConfirm={async () => {
          await new Promise((done) => setTimeout(done, 1200));
          setIsBooked(true);
        }}
      />
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {isBooked && "Booked. We have sent you an email."}
      </p>
    </div>
  );
}
