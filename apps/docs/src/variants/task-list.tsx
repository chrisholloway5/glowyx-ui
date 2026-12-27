import { TaskList, TaskListItem } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type taskList from "../content/items/task-list.ts";

const reasons = { blocked: "Start with Your plan", error: "The policy ended in June" };

export default function TaskListVariant({ state, ...props }: CombinationOf<typeof taskList>) {
  return (
    <TaskList className="w-64" {...props}>
      <TaskListItem
        title="Insurance"
        href="#insurance"
        hint="For the rooms and the machines"
        status={state}
        reason={state === "blocked" || state === "error" ? reasons[state] : undefined}
      />
      <TaskListItem title="Opening hours" href="#hours" status={state} />
    </TaskList>
  );
}
