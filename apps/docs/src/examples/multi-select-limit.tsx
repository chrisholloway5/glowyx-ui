import {
  Field,
  FieldDescription,
  FieldLabel,
  MultiSelect,
  MultiSelectContent,
  MultiSelectField,
} from "glowyx-ui";

const topics = [
  "Architecture",
  "Cooking",
  "Cycling",
  "Gardening",
  "History",
  "Music",
  "Travel",
  "Woodwork",
];

export default function MultiSelectLimit() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Topics for your newsletter</FieldLabel>
      <MultiSelect items={topics} defaultValue={["Cooking", "Travel"]} max={3}>
        <MultiSelectField />
        <MultiSelectContent />
      </MultiSelect>
      <FieldDescription>Three at most.</FieldDescription>
    </Field>
  );
}
