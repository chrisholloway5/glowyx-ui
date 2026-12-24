"use client";

import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  Field,
  FieldDescription,
  FieldLabel,
} from "glowyx-ui";

const titles = [
  "Accountant",
  "Architect",
  "Art director",
  "Carpenter",
  "Data analyst",
  "Head of design",
  "Product designer",
  "Product manager",
  "Teacher",
];

export default function AutocompleteBoth() {
  return (
    <Field name="title" className="w-full max-w-sm">
      <FieldLabel>Job title</FieldLabel>
      <Autocomplete items={titles} mode="both">
        <AutocompleteInput />
        <AutocompleteContent>
          <AutocompleteList>
            {(title: string) => (
              <AutocompleteItem key={title} value={title}>
                {title}
              </AutocompleteItem>
            )}
          </AutocompleteList>
        </AutocompleteContent>
      </Autocomplete>
      <FieldDescription>Type “pro”: the field completes it, and you can type on.</FieldDescription>
    </Field>
  );
}
