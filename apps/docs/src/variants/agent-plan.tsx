import { AgentPlan, type AgentPlanTask } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type agentPlan from "../content/items/agent-plan.ts";

const titles = ["Read the notes", "Write a summary", "Send it"];
const states = {
  draft: ["pending", "pending", "pending"],
  running: ["done", "running", "pending"],
  done: ["done", "done", "done"],
} as const;

export default function AgentPlanVariant({
  variant,
  status,
  editable,
}: CombinationOf<typeof agentPlan>) {
  const items = titles.map(
    (title, i): AgentPlanTask => ({ id: title, title, status: states[status][i] ?? "pending" }),
  );
  return (
    <div className="w-72 max-w-full">
      <AgentPlan
        variant={variant}
        status={status}
        editable={editable === "on"}
        defaultOpen
        defaultItems={items}
      />
    </div>
  );
}
