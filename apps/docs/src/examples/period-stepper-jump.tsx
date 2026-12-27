import {
  PeriodStepper,
  PeriodStepperNext,
  PeriodStepperPicker,
  PeriodStepperPrevious,
  PeriodStepperRow,
  PeriodStepperToday,
} from "glowyx-ui";

export default function PeriodStepperJump() {
  return (
    <PeriodStepper locale="en-GB" variant="joined" max="today" showPartial>
      <PeriodStepperRow>
        <PeriodStepperPrevious />
        <PeriodStepperPicker />
        <PeriodStepperNext />
      </PeriodStepperRow>
      <PeriodStepperToday />
    </PeriodStepper>
  );
}
