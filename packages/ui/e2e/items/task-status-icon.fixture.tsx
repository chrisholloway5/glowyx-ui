import { TaskStatusIcon, type TaskStatusIconProps } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const states = ["pending", "success", "error"] as const;

export function Task() {
  const [state, setState] = useState<TaskStatusIconProps["state"]>("pending");
  return (
    <div>
      {states.map((name) => (
        <button key={name} type="button" onClick={() => setState(name)}>
          {name}
        </button>
      ))}
      <TaskStatusIcon data-testid="line" state={state} size={96} />
      <TaskStatusIcon data-testid="solid" state={state} size={96} look="solid" />
      <TaskStatusIcon data-testid="known" state="pending" value={0.4} size={96} />
      <TaskStatusIcon data-testid="failed" state="error" size={96} />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Task />);
