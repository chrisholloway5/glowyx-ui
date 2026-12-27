import { PeriodStepper } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/period-stepper.ts";

const periods = {
  day: "2026-12-24",
  week: "2026-W52",
  month: "2026-12",
  quarter: "2026-Q4",
  year: "2026",
};

export default function PeriodStepperVariant({
  variant,
  unit,
  size,
  state,
}: CombinationOf<typeof item>) {
  return (
    <PeriodStepper
      locale="en-GB"
      timeZone="UTC"
      now="2026-12-24T12:00Z"
      variant={variant}
      unit={unit}
      size={size}
      defaultValue={periods[unit]}
      max={state === "at-limit" ? periods[unit] : undefined}
      disabled={state === "disabled"}
    />
  );
}
