"use client";

import { Calendar } from "glowyx-ui";
import { useEffect, useState } from "react";

const pounds = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  maximumFractionDigits: 0,
});

/** Stands for a request to your server: the lowest fare of each day in a month. */
async function loadFares(month: string): Promise<Record<string, number>> {
  await new Promise((done) => setTimeout(done, 400));
  return Object.fromEntries(
    Array.from({ length: 31 }, (_, i) => [
      `${month}-${String(i + 1).padStart(2, "0")}`,
      39 + ((i * 17 + Number(month.slice(5)) * 5) % 48),
    ]),
  );
}

export default function CalendarFares() {
  const [day, setDay] = useState<string | null>("2027-03-18");
  const [month, setMonth] = useState("2027-03");
  const [fares, setFares] = useState<Record<string, number>>({});

  useEffect(() => {
    let isCurrent = true;
    loadFares(month).then((loaded) => {
      if (isCurrent) setFares((known) => ({ ...known, ...loaded }));
    });
    return () => {
      isCurrent = false;
    };
  }, [month]);

  const fareOf = (date: string) => {
    const fare = fares[date];
    return fare === undefined ? undefined : pounds.format(fare);
  };
  return (
    <Calendar
      size="lg"
      aria-label="Day of departure"
      value={day}
      onValueChange={setDay}
      month={month}
      onMonthChange={setMonth}
      showOutsideDays={false}
      renderDay={fareOf}
      getDayDescription={(date) => {
        const fare = fareOf(date);
        return fare && `from ${fare}`;
      }}
    />
  );
}
