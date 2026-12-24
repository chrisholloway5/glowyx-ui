import {
  DateRangePicker,
  DateRangePickerContent,
  DateRangePickerField,
  DateRangePickerTrigger,
  Field,
  FieldLabel,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/date-range-picker.ts";

const days = { start: "2026-12-24", end: "2026-12-28" };
const times = { start: "2026-12-24T22:00", end: "2026-12-28T06:00" };

export default function DateRangePickerVariant({
  anatomy,
  panel,
  size,
  state,
}: CombinationOf<typeof item>) {
  const hasTime = panel === "with-time";
  return (
    <Field
      invalid={state === "invalid"}
      disabled={state === "disabled"}
      // An open one keeps room for its popup.
      className={`max-w-full ${hasTime ? "w-90" : "w-72"} ${state === "open" ? "mb-120" : ""}`}
    >
      <FieldLabel>{panel === "with-presets" ? "Period" : "Stay"}</FieldLabel>
      <DateRangePicker
        locale="en-GB"
        timeZone="UTC"
        now="2026-12-10T12:00Z"
        granularity={hasTime ? "minute" : "day"}
        readOnly={state === "read-only"}
        defaultValue={state === "default" ? null : hasTime ? times : days}
        defaultOpen={state === "open"}
      >
        {anatomy === "field" ? (
          <DateRangePickerField size={size} />
        ) : (
          <DateRangePickerTrigger size={size} />
        )}
        <DateRangePickerContent presets={panel === "with-presets"} />
      </DateRangePicker>
    </Field>
  );
}
