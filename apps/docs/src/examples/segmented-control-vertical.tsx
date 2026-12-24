import { SegmentedControl, SegmentedControlItem } from "glowyx-ui";
import { AlignCenter, AlignLeft, AlignRight } from "lucide-react";

export default function SegmentedControlVertical() {
  return (
    <div className="w-44">
      <SegmentedControl
        aria-label="Text alignment"
        defaultValue="start"
        orientation="vertical"
        fullWidth
      >
        <SegmentedControlItem value="start">
          <AlignLeft aria-hidden="true" className="rtl:-scale-x-100" /> Start
        </SegmentedControlItem>
        <SegmentedControlItem value="center">
          <AlignCenter aria-hidden="true" /> Centre
        </SegmentedControlItem>
        <SegmentedControlItem value="end">
          <AlignRight aria-hidden="true" className="rtl:-scale-x-100" /> End
        </SegmentedControlItem>
      </SegmentedControl>
    </div>
  );
}
