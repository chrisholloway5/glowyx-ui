import { ColorPicker, ColorPickerContent, ColorPickerTrigger } from "glowyx-ui";

export default function ColorPickerAlpha() {
  return (
    <div className="flex items-center gap-3">
      <span id="shadow" className="font-medium text-sm">
        Shadow
      </span>
      <ColorPicker alpha format="rgb" aria-labelledby="shadow" defaultValue="rgb(15 23 42 / 0.25)">
        <ColorPickerTrigger />
        <ColorPickerContent />
      </ColorPicker>
    </div>
  );
}
