import { AgentRun, AgentRunActions, AgentRunList, type RunStatus } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const names = ["Invoices", "Photos", "Report"];

function Page() {
  const [statuses, setStatuses] = useState<Record<string, RunStatus>>({});
  const [log, setLog] = useState<string[]>([]);
  const add = (line: string) => setLog((all) => [...all, line]);
  return (
    <main style={{ padding: 16 }}>
      <AgentRunList label="Agents" sort="attention" onValueChange={(name) => add(`open ${name}`)}>
        {names.map((name) => (
          <AgentRun
            key={name}
            value={name}
            title={name}
            status={statuses[name] ?? "running"}
            activity="Reads"
          >
            <AgentRunActions onStop={() => add(`stop ${name}`)} />
          </AgentRun>
        ))}
      </AgentRunList>
      <button
        type="button"
        style={{ marginTop: 100 }}
        onClick={() => setTimeout(() => setStatuses({ Report: "waiting" }), 300)}
      >
        Report waits soon
      </button>
      <ol aria-label="Log">
        {log.map((line, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a log only grows
          <li key={i}>{line}</li>
        ))}
      </ol>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
