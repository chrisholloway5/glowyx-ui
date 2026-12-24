import { SegmentedControl, SegmentedControlItem } from "glowyx-ui";
import { LayoutGrid, List } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type segmentedControl from "../content/items/segmented-control.ts";

const layouts = [
  { value: "list", label: "List", Icon: List },
  { value: "grid", label: "Grid", Icon: LayoutGrid },
];

export default function SegmentedControlVariant({
  variant,
  size,
  orientation,
  width,
  content,
  state,
}: CombinationOf<typeof segmentedControl>) {
  return (
    <div className="w-56 max-w-full">
      <SegmentedControl
        aria-label="Layout"
        defaultValue="list"
        variant={variant}
        size={size}
        orientation={orientation}
        fullWidth={width === "full"}
        disabled={state === "disabled"}
        aria-invalid={state === "invalid" || undefined}
      >
        {layouts.map(({ value, label, Icon }) => (
          <SegmentedControlItem
            key={value}
            value={value}
            aria-label={content === "icon" ? label : undefined}
          >
            {content !== "text" && <Icon aria-hidden="true" />}
            {content !== "icon" && label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </div>
  );
}
