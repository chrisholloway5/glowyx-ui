import { CalendarFrame, useCalendarMonths } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Demo({ name, months }: { name: string; months: number }) {
  const [day, setDay] = useState<string | null>("2026-12-24");
  const calendar = useCalendarMonths({
    months,
    selected: day,
    locale: "en-GB",
    dayState: (date) => ({ selected: date === day }),
    onDayPress: setDay,
  });
  return <CalendarFrame aria-label={name} calendar={calendar} showWeekNumbers={months === 1} />;
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ display: "grid", gap: 40 }}>
    <Demo name="One" months={1} />
    <Demo name="Two" months={2} />
  </main>,
);
