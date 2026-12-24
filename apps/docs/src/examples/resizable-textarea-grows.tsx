import { Field, FieldLabel, ResizableTextarea } from "glowyx-ui";

const notes = `Boiler: serviced in October, next in spring.
Shutter in the hall sticks. Lift it a little first.
Spare keys are with Ines on the ground floor.
Bins go out on Tuesday evening.`;

export default function ResizableTextareaGrows() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Notes on the flat</FieldLabel>
      <ResizableTextarea autoGrow minRows={2} maxRows={8} defaultValue={notes} />
    </Field>
  );
}
