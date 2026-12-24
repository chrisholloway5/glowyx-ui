import { TaskStatusIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type taskStatusIcon from "../content/items/task-status-icon.ts";

export default function TaskStatusIconVariant(props: CombinationOf<typeof taskStatusIcon>) {
  return <TaskStatusIcon {...props} />;
}
