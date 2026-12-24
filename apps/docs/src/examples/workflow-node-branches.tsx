import { WorkflowNode, WorkflowNodeContent, WorkflowPort } from "glowyx-ui";
import { Split } from "lucide-react";

export default function WorkflowNodeBranches() {
  return (
    <WorkflowNode icon={<Split />} title="Does it need an answer?" kind="Condition" tone="chart-2">
      <WorkflowNodeContent>
        <WorkflowPort id="yes" type="out" label="Yes">
          It asks a question, or names a date
        </WorkflowPort>
        <WorkflowPort id="no" type="out" label="No">
          Anything else
        </WorkflowPort>
        <WorkflowPort type="in" side="top" />
      </WorkflowNodeContent>
    </WorkflowNode>
  );
}
