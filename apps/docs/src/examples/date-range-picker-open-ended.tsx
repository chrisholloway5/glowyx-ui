"use client";

import {
  type DateRange,
  DateRangePicker,
  DateRangePickerContent,
  DateRangePickerField,
  Field,
  FieldDescription,
  FieldLabel,
} from "glowyx-ui";
import { useState } from "react";

export default function DateRangePickerOpenEnded() {
  const [valid, setValid] = useState<DateRange | null>({ start: "2027-03-01", end: null });
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Price is valid</FieldLabel>
      <DateRangePicker allowOpen locale="en-GB" value={valid} onValueChange={setValid}>
        <DateRangePickerField clearable />
        <DateRangePickerContent />
      </DateRangePicker>
      <FieldDescription>
        {valid?.start && !valid.end
          ? "Until you change it."
          : "Leave the end empty for a price that stays."}
      </FieldDescription>
    </Field>
  );
}
