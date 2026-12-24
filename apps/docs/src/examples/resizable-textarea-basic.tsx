import { Field, FieldDescription, FieldLabel, ResizableTextarea } from "glowyx-ui";

export default function ResizableTextareaBasic() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Message</FieldLabel>
      <ResizableTextarea placeholder="e.g. The lift on the second floor is stuck again." />
      <FieldDescription>Drag the lower edge for more room.</FieldDescription>
    </Field>
  );
}
