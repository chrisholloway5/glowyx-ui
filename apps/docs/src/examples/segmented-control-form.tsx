"use client";

import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  SegmentedControl,
  SegmentedControlItem,
} from "glowyx-ui";
import { useState } from "react";

export default function SegmentedControlForm() {
  const [saved, setSaved] = useState("");

  return (
    <Form<{ gift: string }>
      aria-label="Delivery"
      className="w-full max-w-sm"
      onFormSubmit={({ gift }) => setSaved(gift === "yes" ? "We will wrap it." : "No wrapping.")}
    >
      <Field name="gift">
        <FieldLabel>Is this a gift?</FieldLabel>
        <SegmentedControl required fullWidth>
          <SegmentedControlItem value="yes">Yes</SegmentedControlItem>
          <SegmentedControlItem value="no">No</SegmentedControlItem>
        </SegmentedControl>
        <FieldDescription>We wrap gifts and leave out the prices.</FieldDescription>
        <FieldError match="valueMissing">Choose yes or no.</FieldError>
      </Field>
      <Button type="submit" className="self-start">
        Save
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {saved}
      </p>
    </Form>
  );
}
