"use client";

import { Fieldset, FieldsetLegend, QuestionMatrix } from "glowyx-ui";
import { useState } from "react";

const days = [
  { value: "mon", label: "Monday" },
  { value: "tue", label: "Tuesday" },
  { value: "wed", label: "Wednesday" },
  { value: "thu", label: "Thursday" },
  { value: "fri", label: "Friday" },
];
const kinds = [
  { value: "client", label: "For clients", min: 0, max: 24, step: 0.5 },
  { value: "own", label: "For ourselves", min: 0, max: 24, step: 0.5 },
];

export default function QuestionMatrixNumbers() {
  const [hours, setHours] = useState<Record<string, Record<string, number>>>({
    mon: { client: 6, own: 2 },
    tue: { client: 7.5 },
  });
  const total = Object.values(hours)
    .flatMap((day) => Object.values(day))
    .reduce((sum, each) => sum + each, 0);
  return (
    <Fieldset className="w-full max-w-2xl">
      <FieldsetLegend>Hours this week</FieldsetLegend>
      <QuestionMatrix
        type="number"
        rows={days}
        columns={kinds}
        value={hours}
        onValueChange={setHours}
      />
      <p className="text-muted-foreground text-sm">{total} hours in all</p>
    </Fieldset>
  );
}
