"use client";

import {
  CharacterCount,
  countText,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Textarea,
} from "glowyx-ui";

const max = 160;

export default function CharacterCountBasic() {
  return (
    <Field
      name="bio"
      validationMode="onBlur"
      validate={(value) =>
        countText(String(value)) > max ? `Shorten it to ${max} characters.` : null
      }
      className="w-full max-w-sm"
    >
      <FieldLabel>About you</FieldLabel>
      <Textarea
        rows={4}
        defaultValue="I bake bread before sunrise and repair old bicycles after lunch."
      />
      <div className="flex flex-wrap justify-between gap-x-4">
        <FieldDescription>Stands below your name.</FieldDescription>
        <CharacterCount max={max} />
      </div>
      <FieldError />
    </Field>
  );
}
