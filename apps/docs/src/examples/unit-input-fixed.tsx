import { Field, FieldLabel, UnitInput, unitSets } from "glowyx-ui";

const hours = unitSets.duration.filter(({ value }) => value === "h");

export default function WeeklyHours() {
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Working time each week</FieldLabel>
      <UnitInput
        units={hours}
        defaultValue={{ amount: 37.5, unit: "h" }}
        min={0}
        max={60}
        step={0.5}
        steppers
      />
    </Field>
  );
}
