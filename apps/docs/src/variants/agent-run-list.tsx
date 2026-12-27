import { AgentRun, AgentRunActions, AgentRunList } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type agentRunList from "../content/items/agent-run-list.ts";

const nothing = () => {};

const activities = {
  pending: "Next in line",
  running: "Reads page 3",
  waiting: "May it send the mail?",
  done: undefined,
  error: undefined,
  stopped: undefined,
};

export default function AgentRunListVariant({
  layout,
  size,
  status,
}: CombinationOf<typeof agentRunList>) {
  return (
    <AgentRunList
      label={`Agents, ${layout}, ${size}, ${status}`}
      layout={layout}
      size={size}
      locale="en-US"
      className="w-80 max-w-full"
    >
      <AgentRun
        value="mail"
        title="Answer the mail"
        agent="Assistant"
        status={status}
        activity={activities[status]}
        progress={status === "running" ? 30 : undefined}
        result={status === "done" ? "Six answers sent" : undefined}
        error="The mail server says no"
        tokens={status === "pending" ? undefined : 12_840}
        startedAt={status === "pending" ? undefined : "2026-03-09T09:00:00Z"}
        endedAt="2026-03-09T09:01:12Z"
      >
        <AgentRunActions onStop={nothing} onRetry={nothing} onAnswer={nothing} />
      </AgentRun>
    </AgentRunList>
  );
}
