"use client";

import { AddToCalendar } from "glowyx-ui";
import { useState } from "react";

const course = {
  id: "courses/pottery",
  title: "Pottery for beginners",
  start: "2030-05-16T18:00",
  end: "2030-05-16T20:00",
  timeZone: "Europe/Berlin",
  // Eight Thursdays, at six by the clocks in Berlin.
  recurrence: { frequency: "weekly", interval: 1, count: 8 },
} as const;

const studio = {
  label: "Studio planner",
  getHref: () => "https://studio.example/planner?add=pottery",
};

export default function AddToCalendarCourse() {
  const [chosen, setChosen] = useState("");
  return (
    <div className="flex flex-col items-center gap-3">
      <AddToCalendar
        event={course}
        fileName="pottery"
        feedHref="webcal://studio.example/courses.ics"
        links={["google", studio]}
        onAdd={(_, label) => setChosen(label)}
      />
      <p className="min-h-5 text-muted-foreground text-sm">{chosen && `Chosen: ${chosen}`}</p>
    </div>
  );
}
