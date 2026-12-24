import { ColorSwatchPicker, Field, FieldLabel } from "glowyx-ui";

const colors = [
  {
    label: "Neutral",
    colors: [
      { value: "#ffffff", name: "White" },
      { value: "#e2e8f0", name: "Mist" },
      { value: "#94a3b8", name: "Slate" },
      { value: "#475569", name: "Graphite" },
      { value: "#1e293b", name: "Ink" },
      { value: "#000000", name: "Black" },
    ],
  },
  {
    label: "Accent",
    colors: [
      { value: "#e11d48", name: "Rose" },
      { value: "#f59e0b", name: "Amber" },
      { value: "#84cc16", name: "Lime" },
      { value: "#14b8a6", name: "Teal" },
      { value: "#0ea5e9", name: "Sky" },
      { value: "#8b5cf6", name: "Violet" },
      { value: "#d946ef", name: "Fuchsia" },
      { value: "#be123c", name: "Cherry" },
    ],
  },
];

export default function ColorSwatchPickerGroups() {
  return (
    <Field name="accent">
      <FieldLabel>Colour of the theme</FieldLabel>
      <ColorSwatchPicker colors={colors} columns={6} shape="square" defaultValue="#14b8a6" />
    </Field>
  );
}
