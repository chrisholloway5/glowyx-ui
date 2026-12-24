import { Toggle, ToggleGroup } from "glowyx-ui";
import { AlignCenter, AlignLeft, AlignRight } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/toggle-group.ts";

const sides = [
  { value: "left", label: "Left", Icon: AlignLeft },
  { value: "centre", label: "Centre", Icon: AlignCenter },
  { value: "right", label: "Right", Icon: AlignRight },
];

export default function ToggleGroupVariant({
  variant,
  size,
  orientation,
}: CombinationOf<typeof item>) {
  const icon = size.startsWith("icon");
  return (
    <ToggleGroup
      aria-label="Alignment"
      variant={variant}
      size={size}
      orientation={orientation}
      defaultValue={["left"]}
    >
      {sides.map(({ value, label, Icon }) => (
        <Toggle key={value} value={value} aria-label={icon ? label : undefined}>
          {icon ? <Icon aria-hidden="true" /> : label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
