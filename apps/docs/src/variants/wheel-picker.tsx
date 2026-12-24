import { DateWheel, TimeWheel, WheelPicker, WheelPickerColumn } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/wheel-picker.ts";

const sizes = ["XS", "S", "M", "L", "XL"].map((label) => ({ value: label, label }));

export default function WheelPickerVariant({
  kind,
  visibleItems,
  size,
  state,
}: CombinationOf<typeof item>) {
  const props = {
    "aria-label": `${kind}, ${visibleItems}, ${size}, ${state}`,
    visibleItems,
    size,
    disabled: state === "disabled",
    invalid: state === "invalid",
  };
  if (kind === "date") return <DateWheel {...props} locale="en-GB" defaultValue="2026-12-24" />;
  if (kind === "time") return <TimeWheel {...props} locale="en-US" defaultValue="09:30" />;
  return (
    <WheelPicker {...props}>
      <WheelPickerColumn aria-label="Size" items={sizes} defaultValue="M" />
    </WheelPicker>
  );
}
