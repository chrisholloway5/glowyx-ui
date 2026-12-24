import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "agent-plan-tasks",
  title: "Agent Plan Tasks",
  description: "What becomes of an Agent Plan that is rewritten, and which part of it shows.",
  exports: ["AgentPlanTask", "AgentPlanTaskStatus"],
} as const satisfies Item;
