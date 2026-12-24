import { ColorSwatchPicker } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type picker from "../content/items/color-swatch-picker.ts";

export default function ColorSwatchPickerVariant({
  shape,
  size,
  mode,
  names,
  state,
}: CombinationOf<typeof picker>) {
  const colors = [
    { value: "#1d4ed8", name: "Blue", unavailable: state === "unavailable" },
    { value: "#facc15", name: "Yellow" },
    { value: "#ffffff", name: "White" },
    { value: "#111111", name: "Black" },
  ];
  const chosen = state === "default" ? [] : ["#1d4ed8", "#ffffff"];
  const look = {
    "aria-label": "Colour",
    colors,
    shape,
    size,
    showName: names === "each",
    disabled: state === "disabled",
  };
  return mode === "several" ? (
    <ColorSwatchPicker {...look} multiple defaultValue={chosen} />
  ) : (
    <ColorSwatchPicker {...look} defaultValue={chosen[0] ?? null} />
  );
}
