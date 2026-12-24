import { Field, FieldLabel, TagsInput } from "glowyx-ui";

const labels = [
  "accessibility",
  "bug",
  "documentation",
  "duplicate",
  "good first issue",
  "help wanted",
  "performance",
  "question",
];

export default function TagsInputSuggestions() {
  return (
    <Field name="labels" className="w-full max-w-sm">
      <FieldLabel>Labels</FieldLabel>
      <TagsInput
        defaultValue={["bug"]}
        suggestions={labels}
        placeholder="Type to find a label"
        showClear
      />
    </Field>
  );
}
