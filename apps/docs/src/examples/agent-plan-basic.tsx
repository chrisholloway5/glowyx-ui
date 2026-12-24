import { AgentPlan, type AgentPlanTask } from "glowyx-ui";

const items: AgentPlanTask[] = [
  { id: "read", title: "Read the old price page", status: "done" },
  { id: "list", title: "List every price and where it is used", status: "done", note: "23 prices" },
  {
    id: "move",
    title: "Move the prices into one file",
    status: "running",
    items: [
      { id: "plans", title: "Plans", status: "done" },
      { id: "extras", title: "Extras", status: "running" },
    ],
  },
  { id: "table", title: "Build the new table", status: "pending" },
  { id: "phone", title: "Check it on a phone", status: "pending" },
  { id: "test", title: "Run the tests", status: "pending" },
  { id: "note", title: "Write down what changed", status: "pending" },
];

export default function AgentPlanBasic() {
  return <AgentPlan label="New price page" items={items} className="max-w-md" />;
}
