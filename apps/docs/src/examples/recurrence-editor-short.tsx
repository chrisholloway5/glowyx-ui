import { Field, FieldLabel, RecurrenceSelect } from "glowyx-ui";

export default function RecurrenceEditorShort() {
  return (
    <Field name="repeats" className="w-full max-w-xs">
      <FieldLabel nativeLabel={false} render={<div />}>
        Repeats
      </FieldLabel>
      <RecurrenceSelect start="2026-12-24T09:00" locale="en-GB" />
    </Field>
  );
}
