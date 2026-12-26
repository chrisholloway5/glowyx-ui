import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "period-stepper-picker",
  title: "Period Stepper Picker",
  description: "The period of a Period Stepper as a button that opens a calendar.",
  exports: ["PeriodStepperPicker", "PeriodStepperPickerOwnProps", "PeriodStepperPickerProps"],
} as const satisfies Item;
