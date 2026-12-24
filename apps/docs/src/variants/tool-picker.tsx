import { ToolPicker, ToolPickerItem, ToolPickerTrigger } from "glowyx-ui";
import { CalendarDays } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type toolPicker from "../content/items/tool-picker.ts";

const nothing = () => {};

export default function ToolPickerVariant({
  variant,
  size,
  status,
}: CombinationOf<typeof toolPicker>) {
  return (
    <div className="flex w-72 max-w-full flex-col gap-3">
      <ToolPicker size={size} defaultValue={status === "ready" ? ["calendar"] : []}>
        <ToolPickerTrigger variant={variant} />
        <ToolPickerItem
          value="calendar"
          title="Calendar"
          description="Reads your events"
          icon={<CalendarDays />}
          status={status}
          onConnect={nothing}
        />
      </ToolPicker>
    </div>
  );
}
