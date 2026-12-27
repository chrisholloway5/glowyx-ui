"use client";

import {
  AccessListAdd,
  Field,
  FieldLabel,
  MultiSelect,
  MultiSelectContent,
  MultiSelectField,
} from "glowyx-ui";

const people = ["Ben Okoro", "Kim Tanaka", "Lea Novak"];
const rights = [
  { id: "view", label: "Can view" },
  { id: "edit", label: "Can edit" },
];

export default function AccessListAddBasic() {
  return (
    <AccessListAdd
      rights={rights}
      picker={({ value, onValueChange }) => (
        <Field>
          <FieldLabel>People to add</FieldLabel>
          <MultiSelect items={people} value={value} onValueChange={onValueChange}>
            <MultiSelectField />
            <MultiSelectContent />
          </MultiSelect>
        </Field>
      )}
      onAdd={() => new Promise((done) => setTimeout(done, 800))}
    />
  );
}
