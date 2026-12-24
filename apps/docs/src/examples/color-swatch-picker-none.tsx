import { ColorSwatchPicker, Field, FieldLabel } from "glowyx-ui";

const colors = [
  { value: "#fef08a", name: "Yellow" },
  { value: "#bbf7d0", name: "Green" },
  { value: "#bae6fd", name: "Blue" },
  { value: "#fbcfe8", name: "Pink" },
];

export default function ColorSwatchPickerNone() {
  return (
    <Field name="marker">
      <FieldLabel>Marker</FieldLabel>
      <ColorSwatchPicker allowNone noneLabel="No marker" colors={colors} />
    </Field>
  );
}
