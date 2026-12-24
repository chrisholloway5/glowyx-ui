"use client";

import { Button, EditableChart } from "glowyx-ui";
import { useState } from "react";

const hours = [
  { day: "Mon", hours: 8 },
  { day: "Tue", hours: 7.5 },
  { day: "Wed", hours: 8 },
  { day: "Thu", hours: null },
  { day: "Fri", hours: null },
];

export default function EditableChartForm() {
  const [sent, setSent] = useState("");

  return (
    <form
      className="flex w-full max-w-lg flex-col gap-3"
      onReset={() => setSent("")}
      onSubmit={(event) => {
        event.preventDefault();
        const all = new FormData(event.currentTarget).getAll("hours");
        setSent(`Sent: ${all.map((value) => value || "none").join(", ")}`);
      }}
    >
      <EditableChart
        data={hours}
        index="day"
        valueKey="hours"
        valueLabel="Hours"
        name="hours"
        step={0.5}
        max={10}
        label="Hours worked this week"
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit">Send</Button>
        <Button type="reset" variant="outline">
          Reset
        </Button>
        <p role="status" className="text-muted-foreground text-sm">
          {sent}
        </p>
      </div>
    </form>
  );
}
