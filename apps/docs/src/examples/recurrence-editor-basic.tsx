"use client";

import {
  DatePicker,
  DatePickerContent,
  DatePickerField,
  Field,
  FieldLabel,
  RecurrenceEditor,
} from "glowyx-ui";
import { useState } from "react";

export default function RecurrenceEditorBasic() {
  const [start, setStart] = useState("2026-12-24");
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <Field>
        <FieldLabel>Starts</FieldLabel>
        <DatePicker
          locale="en-GB"
          value={start}
          onValueChange={(day) => {
            if (day) setStart(day);
          }}
        >
          <DatePickerField />
          <DatePickerContent />
        </DatePicker>
      </Field>
      <RecurrenceEditor
        name="repeats"
        locale="en-GB"
        start={start}
        defaultValue="FREQ=WEEKLY;INTERVAL=2;BYDAY=TH"
      />
    </div>
  );
}
