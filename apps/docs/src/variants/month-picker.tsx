import {
  Field,
  FieldLabel,
  MonthGrid,
  MonthPicker,
  MonthPickerContent,
  MonthPickerField,
  type MonthPickerProps,
  MonthPickerTrigger,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/month-picker.ts";

const values = {
  month: ["2026-03", "2026-08"],
  quarter: ["2026-Q2", "2026-Q3"],
  year: ["2020", "2024"],
} as const;

export default function MonthPickerVariant({
  unit,
  selection,
  anatomy,
  size,
  state,
}: CombinationOf<typeof item>) {
  const [start, end] = values[unit];
  const isFilled = state !== "default";
  const options = {
    unit,
    size,
    locale: "en-GB",
    now: "2026-12-24T12:00:00Z",
    disabled: state === "disabled",
    readOnly: state === "read-only",
    ...(selection === "range"
      ? { range: true, defaultValue: isFilled ? { start, end } : null }
      : { defaultValue: isFilled ? start : null }),
  } satisfies MonthPickerProps;

  if (anatomy === "grid") return <MonthGrid aria-label="Period" {...options} />;
  return (
    <Field className="w-56">
      <FieldLabel>Period</FieldLabel>
      <MonthPicker {...options}>
        {anatomy === "field" ? <MonthPickerField /> : <MonthPickerTrigger />}
        <MonthPickerContent />
      </MonthPicker>
    </Field>
  );
}
