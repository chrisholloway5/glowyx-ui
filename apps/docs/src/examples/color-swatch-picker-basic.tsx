import { ColorSwatchPicker, Field, FieldLabel } from "glowyx-ui";

const colors = [
  { value: "#b91c1c", name: "Red" },
  { value: "#ea580c", name: "Orange" },
  { value: "#facc15", name: "Yellow" },
  { value: "#15803d", name: "Green" },
  { value: "#1d4ed8", name: "Blue" },
  { value: "#7e22ce", name: "Purple" },
];

export default function ColorSwatchPickerBasic() {
  return (
    <Field name="color">
      <FieldLabel>Colour of the label</FieldLabel>
      <ColorSwatchPicker colors={colors} defaultValue="#1d4ed8" />
    </Field>
  );
}
