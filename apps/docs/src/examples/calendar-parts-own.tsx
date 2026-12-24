"use client";

import { CalendarFrame, useCalendarMonths } from "glowyx-ui";
import { useState } from "react";

const lunarMonth = 29.530588853;
const aNewMoon = Date.UTC(2000, 0, 6, 18, 14);

/** How far the moon is on its way from one new moon to the next, 0 to 1, at noon in London. */
function phaseOf(date: string) {
  const days = (Date.parse(`${date}T12:00Z`) - aNewMoon) / 86_400_000;
  return (((days / lunarMonth) % 1) + 1) % 1;
}

/** Named only on the day that is nearest to it. */
function nameOf(phase: number) {
  const names = ["new moon", "first quarter", "full moon", "last quarter"];
  const quarter = Math.round(phase * 4);
  return Math.abs(phase * 4 - quarter) < 2 / lunarMonth ? names[quarter % 4] : undefined;
}

function Moon({ phase }: { phase: number }) {
  const width = 7 * Math.cos(phase * 2 * Math.PI);
  const isWaxing = phase < 0.5;
  // The bright rim, and back along the edge of the shadow. It bends the other way after the quarter.
  const rim = `M8 1A7 7 0 0 ${isWaxing ? 1 : 0} 8 15`;
  const shadow = `A${Math.abs(width)} 7 0 0 ${width > 0 === isWaxing ? 0 : 1} 8 1Z`;
  return (
    <svg viewBox="0 0 16 16" className="size-3" aria-hidden="true">
      <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeOpacity="0.5" />
      <path d={rim + shadow} className="fill-chart-3" />
    </svg>
  );
}

export default function CalendarPartsOwn() {
  const [night, setNight] = useState<string | null>(null);
  const calendar = useCalendarMonths({
    selected: night,
    dayState: (date) => ({ selected: date === night }),
    onDayPress: setNight,
    getDayDescription: (date) => nameOf(phaseOf(date)),
  });
  return (
    <CalendarFrame
      aria-label="Phases of the moon"
      calendar={calendar}
      size="lg"
      renderDay={(date) => <Moon phase={phaseOf(date)} />}
    />
  );
}
