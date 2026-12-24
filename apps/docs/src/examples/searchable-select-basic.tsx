"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxSearch,
  ComboboxTrigger,
  Field,
  FieldLabel,
} from "glowyx-ui";

const projects = [
  "Annual report",
  "Autumn campaign",
  "Careers page",
  "Customer survey",
  "Data export",
  "Design system",
  "Help centre",
  "Invoicing",
  "Mobile app",
  "New office",
  "Onboarding",
  "Partner portal",
  "Price list",
  "Search",
  "Team offsite",
  "Website",
];

export default function SearchableSelectBasic() {
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Project</FieldLabel>
      <Combobox items={projects}>
        <ComboboxTrigger placeholder="Choose a project" showClear />
        <ComboboxContent>
          <ComboboxSearch placeholder="Find a project" />
          <ComboboxEmpty>No project found.</ComboboxEmpty>
          <ComboboxList>
            {(project: string) => (
              <ComboboxItem key={project} value={project}>
                {project}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  );
}
