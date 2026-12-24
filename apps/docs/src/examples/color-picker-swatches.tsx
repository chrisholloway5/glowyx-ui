import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerContent,
  ColorPickerHue,
  ColorPickerInput,
  ColorPickerSwatches,
  ColorPickerTrigger,
} from "glowyx-ui";

const brand = [
  { value: "#0f766e", name: "Harbour" },
  { value: "#134e4a", name: "Deep water" },
  { value: "#f97316", name: "Buoy" },
  { value: "#fde68a", name: "Sand" },
  { value: "#f8fafc", name: "Foam" },
];

export default function ColorPickerSwatchesExample() {
  return (
    <ColorPicker aria-label="Background" defaultValue="#0f766e">
      <ColorPickerTrigger />
      <ColorPickerContent>
        <ColorPickerSwatches aria-label="Our colours" colors={brand} />
        <ColorPickerArea />
        <ColorPickerHue />
        <ColorPickerInput />
      </ColorPickerContent>
    </ColorPicker>
  );
}
