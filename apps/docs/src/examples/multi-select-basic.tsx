import { Field, FieldLabel, MultiSelect, MultiSelectContent, MultiSelectField } from "glowyx-ui";

const skills = [
  "Accounting",
  "Copywriting",
  "Customer support",
  "Data analysis",
  "Interviewing",
  "Negotiation",
  "Photography",
  "Project management",
  "Public speaking",
  "Translation",
];

export default function MultiSelectBasic() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Skills</FieldLabel>
      <MultiSelect items={skills} defaultValue={["Interviewing", "Public speaking"]}>
        <MultiSelectField placeholder="e.g. Translation" showClear />
        <MultiSelectContent />
      </MultiSelect>
    </Field>
  );
}
