import { PeriodPicker, PeriodPickerContent, PeriodPickerTrigger } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/period-picker.ts";

export default function PeriodPickerVariant({
  compare,
  layout,
  size,
  state,
}: CombinationOf<typeof item>) {
  return (
    // An open one keeps room for its popup.
    <div className={state === "open" ? "mb-120 max-w-full" : "max-w-full"}>
      <PeriodPicker
        locale="en-GB"
        timeZone="UTC"
        now="2026-12-24T12:00Z"
        disabled={state === "disabled"}
        defaultOpen={state === "open"}
        defaultValue={{
          start: "2026-12-01",
          end: "2026-12-14",
          compare: compare === "on" ? "previous-period" : "none",
        }}
      >
        <PeriodPickerTrigger layout={layout} size={size} />
        <PeriodPickerContent />
      </PeriodPicker>
    </div>
  );
}
