"use client";

import {
  Button,
  ColorField,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
} from "glowyx-ui";
import { useState } from "react";

export default function ColorPickerBasic() {
  const [saved, setSaved] = useState("");

  return (
    <Form
      aria-label="Calendar"
      className="w-full max-w-xs"
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(String(new FormData(event.currentTarget).get("color")));
      }}
    >
      <Field name="color">
        <FieldLabel>Calendar colour</FieldLabel>
        <ColorField required defaultValue="#1d4ed8" />
        <FieldDescription>Your appointments are shown in it.</FieldDescription>
        <FieldError match="valueMissing">Choose a colour.</FieldError>
      </Field>
      <Button type="submit" className="self-start">
        Save
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {saved && `Saved ${saved}`}
      </p>
    </Form>
  );
}
