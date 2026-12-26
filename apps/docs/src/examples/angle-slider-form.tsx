"use client";

import {
  AngleSlider,
  AngleSliderValue,
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  Form,
} from "glowyx-ui";
import { useState } from "react";

export default function AngleSliderForm() {
  const [saved, setSaved] = useState("");

  return (
    <Form<{ rotation: number }>
      aria-label="Label printer"
      onFormSubmit={({ rotation }) => setSaved(`Labels are printed at ${rotation} degrees.`)}
    >
      <Field name="rotation">
        <FieldLabel>Rotation of the label</FieldLabel>
        <AngleSlider variant="ring" size="lg" defaultValue={90} snap={[0, 90, 180, 270]}>
          <AngleSliderValue input />
        </AngleSlider>
        <FieldDescription>Turn it, or type the degrees.</FieldDescription>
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
