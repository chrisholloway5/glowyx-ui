"use client";

import { DateStrip, LocalTime } from "glowyx-ui";
import { useState } from "react";

const today = "2026-12-24";
const places: Record<string, number> = {
  "2026-12-24": 2,
  "2026-12-28": 6,
  "2026-12-29": 1,
  "2026-12-30": 4,
  "2027-01-11": 8,
  "2027-01-12": 8,
  "2027-01-13": 5,
};
const freeOn = (date: string) => places[date] ?? 0;

export default function DateStripBooking() {
  const [day, setDay] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <DateStrip
        aria-label="Day of the yoga class"
        aligned={false}
        today={today}
        min={today}
        max="2027-01-20"
        value={day}
        onValueChange={setDay}
        isDateDisabled={(date) => freeOn(date) === 0}
        getDayDescription={(date) =>
          freeOn(date) ? `Free places: ${freeOn(date)}` : "Full, or no class"
        }
        renderDay={(date) => (freeOn(date) ? `${freeOn(date)} free` : "Full")}
        findNextFree={(after) =>
          Object.keys(places)
            .sort()
            .find((date) => date > after)
        }
      />
      <p className="px-2.5 text-muted-foreground text-sm">
        {day ? (
          <>
            Your class: <LocalTime value={`${day}T18:00`} dateStyle="full" />
          </>
        ) : (
          "Choose a day for your class."
        )}
      </p>
    </div>
  );
}
