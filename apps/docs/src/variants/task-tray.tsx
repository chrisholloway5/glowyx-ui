import { TaskTrayItem } from "glowyx-ui";
import { FileTextIcon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type taskTray from "../content/items/task-tray.ts";

export default function TaskTrayVariant({ status, size }: CombinationOf<typeof taskTray>) {
  const nothing = () => {};
  return (
    <ul className="w-80 max-w-full rounded-lg border border-border bg-popover py-1">
      <TaskTrayItem
        size={size}
        task={{
          id: "report",
          title: "Annual report.pdf",
          icon: <FileTextIcon />,
          status,
          progress: status === "running" || status === "paused" ? 60 : null,
          error: status === "failed" ? "The connection was lost" : undefined,
          onCancel: nothing,
          onRetry: status === "failed" ? nothing : undefined,
        }}
        onRemove={nothing}
      />
    </ul>
  );
}
