import {
  type RunStatus,
  WorkflowNode,
  WorkflowNodeContent,
  WorkflowNodeFooter,
  WorkflowPort,
} from "glowyx-ui";

const states: (RunStatus | undefined)[] = [
  undefined,
  "pending",
  "running",
  "waiting",
  "done",
  "error",
  "stopped",
];

/** The same step in every state, and once with an error, chosen and left out. */
export function States() {
  const step = { title: "Draft the answers to every mail that is still open", kind: "Model" };
  return (
    <main>
      {states.map((status) => (
        <WorkflowNode key={status ?? "none"} {...step} status={status}>
          <WorkflowNodeFooter startedAt={status && 0} endedAt={status && 72_000}>
            {status && "14 of 14, and a word more than fits into the line"}
          </WorkflowNodeFooter>
        </WorkflowNode>
      ))}
      <WorkflowNode {...step} error={"The shop didn't answer. ".repeat(20)}>
        <WorkflowNodeFooter />
      </WorkflowNode>
      <WorkflowNode {...step} selected>
        <WorkflowNodeFooter />
      </WorkflowNode>
      <WorkflowNode {...step} disabled>
        <WorkflowNodeFooter />
      </WorkflowNode>
    </main>
  );
}

export function Small() {
  return (
    <main>
      <WorkflowNode size="sm" title="Look over the drafts" kind="Person or team" status="waiting" />
    </main>
  );
}

export function Ways() {
  return (
    <main style={{ padding: 40 }}>
      <WorkflowNode title="Does it need an answer?" kind="Condition">
        <WorkflowNodeContent>
          <WorkflowPort type="in" />
          <WorkflowPort id="yes" type="out" label="Yes">
            It asks a question, or it names a date, or somebody waits for a word from you
          </WorkflowPort>
          <WorkflowPort id="no" type="out" label="No">
            Anything else
          </WorkflowPort>
        </WorkflowNodeContent>
      </WorkflowNode>
    </main>
  );
}
