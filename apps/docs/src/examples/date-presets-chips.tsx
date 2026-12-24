"use client";

import { DatePresets, type DateRange, dateRangePresets, Field, FieldLabel, Input } from "glowyx-ui";
import { useState } from "react";

const offered = ["last-7-days", "last-30-days", "last-90-days", "year-to-date"];
const presets = dateRangePresets.filter(({ id }) => offered.includes(id));

export default function DatePresetsChips() {
  const [range, setRange] = useState<DateRange | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const setEnd = (end: keyof DateRange) => (event: { target: { value: string } }) =>
    setRange({ start: null, end: null, ...range, [end]: event.target.value || null });
  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <DatePresets
        orientation="horizontal"
        presets={presets}
        value={range}
        onValueChange={(next) => {
          setRange(next);
          setIsEditing(false);
        }}
        custom
        onCustom={() => setIsEditing(true)}
      />
      {isEditing && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel>From</FieldLabel>
            <Input type="date" value={range?.start ?? ""} onChange={setEnd("start")} />
          </Field>
          <Field>
            <FieldLabel>To</FieldLabel>
            <Input type="date" value={range?.end ?? ""} onChange={setEnd("end")} />
          </Field>
        </div>
      )}
    </div>
  );
}
