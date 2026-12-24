import { Field, FieldDescription, FieldLabel, TagsInput } from "glowyx-ui";

export default function TagsInputBasic() {
  return (
    <Field name="keywords" className="w-full max-w-sm">
      <FieldLabel>Keywords</FieldLabel>
      <TagsInput defaultValue={["sourdough", "rye flour", "overnight"]} />
      <FieldDescription>Press Enter or type a comma after each one.</FieldDescription>
    </Field>
  );
}
