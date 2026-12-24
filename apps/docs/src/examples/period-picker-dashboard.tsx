"use client";

import {
  addDays,
  dateRangePresets,
  formatDate,
  LineChart,
  PeriodPicker,
  PeriodPickerContent,
  PeriodPickerTrigger,
  type PeriodPickerValue,
  resolvePeriod,
  useToday,
} from "glowyx-ui";
import { useState } from "react";

const presets = dateRangePresets.filter(({ id }) => /^(last-\d+-days|(this|last)-month)$/.test(id));

/** Stands for your numbers: fewer visitors at the weekend, and a few more every week. */
function visitorsOn(date: string) {
  const day = Date.parse(date) / 86_400_000;
  const isWeekend = [2, 3].includes(day % 7);
  return Math.round((isWeekend ? 260 : 420) + (day - 20_400) * 0.4 + 35 * Math.sin(day * 1.7));
}

export default function PeriodPickerDashboard() {
  const [period, setPeriod] = useState<PeriodPickerValue>({
    preset: "last-30-days",
    compare: "previous-period",
  });
  const today = useToday();
  const { current, previous, days } = (today && resolvePeriod(period, today)) || {};

  const visits = Array.from({ length: current?.start ? (days ?? 0) : 0 }, (_, i) => {
    const date = addDays(current?.start ?? "", i);
    const before = previous?.start && addDays(previous.start, i);
    return {
      date: formatDate(date, { locale: "en-GB", parts: { day: "numeric", month: "short" } }),
      visitors: visitorsOn(date),
      before: before && before <= (previous?.end ?? "") ? visitorsOn(before) : null,
    };
  });

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <PeriodPicker
        locale="en-GB"
        presets={presets}
        min="2025-01-01"
        value={period}
        onValueChange={setPeriod}
      >
        <PeriodPickerTrigger size="sm" className="self-start" />
        <PeriodPickerContent />
      </PeriodPicker>
      <LineChart
        data={visits}
        index="date"
        series={[
          { key: "visitors", label: "Visitors" },
          ...(previous
            ? [{ key: "before" as const, label: "Before", color: "var(--muted-foreground)" }]
            : []),
        ]}
        label="Visitors per day"
        locale="en-GB"
      />
    </div>
  );
}
