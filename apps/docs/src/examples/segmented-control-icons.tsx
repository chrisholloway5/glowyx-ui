import { SegmentedControl, SegmentedControlItem } from "glowyx-ui";
import { LayoutGrid, List, Moon, Sun } from "lucide-react";

export default function SegmentedControlIcons() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <SegmentedControl aria-label="Layout" defaultValue="list" size="sm">
        <SegmentedControlItem value="list" aria-label="List">
          <List />
        </SegmentedControlItem>
        <SegmentedControlItem value="grid" aria-label="Grid">
          <LayoutGrid />
        </SegmentedControlItem>
      </SegmentedControl>
      <SegmentedControl aria-label="Theme" defaultValue="light" variant="outline">
        <SegmentedControlItem value="light">
          <Sun aria-hidden="true" /> Light
        </SegmentedControlItem>
        <SegmentedControlItem value="dark">
          <Moon aria-hidden="true" /> Dark
        </SegmentedControlItem>
      </SegmentedControl>
    </div>
  );
}
