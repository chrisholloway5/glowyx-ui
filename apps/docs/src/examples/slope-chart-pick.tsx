"use client";

import { SlopeChart } from "glowyx-ui";
import { useState } from "react";

const courses = [
  { id: "c1", course: "Pottery", signups: 0.42, finished: 0.71, teacher: "Room 4, Tuesdays" },
  { id: "c2", course: "Spanish", signups: 0.68, finished: 0.55, teacher: "Room 1, Mondays" },
  { id: "c3", course: "Woodwork", signups: 0.51, finished: 0.64, teacher: "Workshop, Fridays" },
  { id: "c4", course: "First aid", signups: 0.87, finished: 0.93, teacher: "Hall, Saturdays" },
  { id: "c5", course: "Photography", signups: 0.6, finished: 0.44, teacher: "Room 2, Thursdays" },
];

export default function SlopeChartPick() {
  const [id, setId] = useState<string | null>("c5");
  const picked = courses.find((course) => course.id === id);
  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <SlopeChart
        data={courses}
        index="course"
        idKey="id"
        columns={[
          { key: "signups", label: "Last term" },
          { key: "finished", label: "This term" },
        ]}
        value={id}
        onValueChange={setId}
        format={{ style: "percent" }}
        label="Share of people who finish a course"
      />
      <p aria-live="polite" className="min-h-6 text-sm">
        {picked ? `${picked.course}: ${picked.teacher}` : "No course is selected."}
      </p>
    </div>
  );
}
