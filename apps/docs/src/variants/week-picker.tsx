import { WeekCalendar, WeekPicker, WeekPickerContent, WeekPickerTrigger } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/week-picker.ts";

export default function WeekPickerVariant({
  numbering,
  anatomy,
  size,
  state,
}: CombinationOf<typeof item>) {
  const label = `Week, ${numbering}, ${anatomy}, ${size}, ${state}`;
  const isChosen = state !== "default";
  const weeks = {
    locale: "en-US",
    today: "2026-12-10",
    defaultMonth: "2026-12",
    size,
    disabled: state === "disabled",
    readOnly: state === "read-only",
    ...(numbering === "iso"
      ? { numbering, defaultValue: isChosen ? "2026-W52" : null }
      : {
          numbering,
          defaultValue: isChosen ? { start: "2026-12-20", end: "2026-12-26" } : null,
        }),
  } as const;
  return anatomy === "calendar" ? (
    <WeekCalendar aria-label={label} {...weeks} />
  ) : (
    <WeekPicker {...weeks} className="w-72">
      <WeekPickerTrigger aria-label={label} suppressHydrationWarning />
      <WeekPickerContent />
    </WeekPicker>
  );
}
