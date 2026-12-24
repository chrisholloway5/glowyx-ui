"use client";

import {
  PeriodPicker,
  PeriodPickerContent,
  PeriodPickerTrigger,
  type PeriodPickerValue,
} from "glowyx-ui";
import { useState } from "react";

const steps = { hour: "an hour", day: "a day", week: "a week", month: "a month" };

export default function PeriodPickerBucket() {
  const [period, setPeriod] = useState<PeriodPickerValue>({
    preset: "last-90-days",
    bucket: "week",
  });
  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <PeriodPicker
        showBuckets
        compareOptions={[]}
        locale="en-GB"
        value={period}
        onValueChange={setPeriod}
      >
        <PeriodPickerTrigger />
        <PeriodPickerContent />
      </PeriodPicker>
      <p className="text-muted-foreground text-sm">
        Orders, one bar for {steps[period.bucket ?? "day"]}.
      </p>
    </div>
  );
}
