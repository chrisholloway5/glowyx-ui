"use client";

import {
  type DashboardPeriod,
  PeriodPicker,
  PeriodPickerContent,
  PeriodPickerTrigger,
} from "glowyx-ui";

export interface PeriodControlProps {
  value: DashboardPeriod;
  onValueChange: (value: DashboardPeriod) => void;
  label: string;
  locale: Intl.LocalesArgument;
  timeZone: string | undefined;
  now: Date | number | undefined;
}

/** The date picker comes with the first press on the period: it is the heaviest part. */
export default function PeriodControl({ label, ...props }: PeriodControlProps) {
  return (
    <PeriodPicker {...props} defaultOpen>
      <PeriodPickerTrigger aria-label={label} size="sm" />
      <PeriodPickerContent />
    </PeriodPicker>
  );
}
