"use client";

import {
  Button,
  Field,
  FieldError,
  FieldLabel,
  Form,
  NativeSelect,
  NativeSelectOption,
} from "glowyx-ui";
import { useState } from "react";

export default function NativeSelectForm() {
  const [booked, setBooked] = useState("");
  return (
    <Form<{ people: string }>
      aria-label="Book a table"
      className="w-full max-w-sm"
      onFormSubmit={({ people }) => setBooked(`Booked for ${people}.`)}
      onReset={() => setBooked("")}
    >
      <Field name="people">
        <FieldLabel>How many are you?</FieldLabel>
        <NativeSelect required placeholder="Choose">
          <NativeSelectOption value="one or two">1 or 2 people</NativeSelectOption>
          <NativeSelectOption value="three to five">3 to 5 people</NativeSelectOption>
          <NativeSelectOption value="six to ten">6 to 10 people</NativeSelectOption>
          <NativeSelectOption value="more than ten" disabled>
            More than 10: please call us
          </NativeSelectOption>
        </NativeSelect>
        <FieldError match="valueMissing">Say how big your table should be.</FieldError>
      </Field>
      <div className="flex gap-2">
        <Button type="submit">Book</Button>
        <Button type="reset" variant="ghost">
          Start again
        </Button>
      </div>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {booked}
      </p>
    </Form>
  );
}
