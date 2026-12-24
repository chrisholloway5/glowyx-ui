"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxSearch,
  ComboboxTrigger,
  ComboboxValue,
  Field,
  FieldLabel,
} from "glowyx-ui";

const topics = [
  "Accessibility",
  "Billing",
  "Bug",
  "Documentation",
  "Feature request",
  "Performance",
  "Question",
  "Security",
];

export default function SearchableSelectMultiple() {
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Labels</FieldLabel>
      <Combobox items={topics} multiple defaultValue={["Bug", "Performance"]}>
        <ComboboxTrigger placeholder="Any label" showClear>
          <ComboboxValue>
            {(chosen: string[]) => (chosen.length === 1 ? chosen[0] : `${chosen.length} labels`)}
          </ComboboxValue>
        </ComboboxTrigger>
        <ComboboxContent>
          <ComboboxSearch placeholder="Find a label" />
          <ComboboxEmpty>No label found.</ComboboxEmpty>
          <ComboboxList>
            {(topic: string) => (
              <ComboboxItem key={topic} value={topic}>
                {topic}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  );
}
