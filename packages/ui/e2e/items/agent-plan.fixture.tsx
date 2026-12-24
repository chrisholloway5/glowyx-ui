import { AgentPlan, type AgentPlanTask } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const draft: AgentPlanTask[] = ["Read", "Write", "Test"].map((title) => ({
  id: title,
  title,
  status: "pending",
}));

function Draft() {
  return (
    <div style={{ width: 400 }}>
      <AgentPlan label="Draft" status="draft" editable defaultItems={draft} />
    </div>
  );
}

function Bar() {
  const [isDone, setDone] = useState(false);
  return (
    <div style={{ width: 400 }}>
      <AgentPlan
        variant="bar"
        label="Bar"
        items={draft.map((task) => ({ ...task, status: isDone ? "done" : "running" }))}
      />
      <button type="button" onClick={() => setDone(true)}>
        Finish
      </button>
    </div>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main>
      <Draft />
      <Bar />
    </main>,
  );
}
