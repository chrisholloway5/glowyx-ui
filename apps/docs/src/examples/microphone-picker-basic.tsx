import { Field, FieldDescription, FieldLabel, MicrophonePicker } from "glowyx-ui";

export default function MicrophonePickerBasic() {
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Microphone</FieldLabel>
      <MicrophonePicker name="microphone" />
      <FieldDescription>
        Open the list and speak: the bar shows whether it hears you.
      </FieldDescription>
    </Field>
  );
}
