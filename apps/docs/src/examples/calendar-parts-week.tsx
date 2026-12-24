"use client";

import { addDays, CalendarFrame, startOfWeek, useCalendarMonths } from "glowyx-ui";
import { useState } from "react";

const mondayOf = (date: string) => startOfWeek(date, 1);

export default function CalendarPartsWeek() {
  const [week, setWeek] = useState("2027-03-08");
  const [hovered, setHovered] = useState<string | null>(null);
  const calendar = useCalendarMonths({
    selected: week,
    weekStartsOn: 1,
    min: "2026-06-01",
    max: "2028-05-31",
    onDayPress: (date) => setWeek(mondayOf(date)),
    onDayHighlight: setHovered,
    dayState: (date) => {
      const monday = mondayOf(date);
      const isChosen = monday === week;
      if (!isChosen && (!hovered || monday !== mondayOf(hovered))) return undefined;
      const isFirst = date === monday;
      const isLast = date === addDays(monday, 6);
      return {
        selected: isChosen && (isFirst || isLast),
        rangeStart: isFirst,
        rangeMiddle: !isFirst && !isLast,
        rangeEnd: isLast,
        preview: !isChosen,
      };
    },
  });
  return (
    <CalendarFrame
      aria-label="Week of the report"
      calendar={calendar}
      caption="menus"
      showWeekNumbers
    />
  );
}
