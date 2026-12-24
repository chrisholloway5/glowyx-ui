import { WorkflowNode } from "glowyx-ui";
import { PenLine } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type workflowNode from "../content/items/workflow-node.ts";

export default function WorkflowNodeVariant({
  tone,
  size,
  status,
  state,
}: CombinationOf<typeof workflowNode>) {
  return (
    <WorkflowNode
      icon={<PenLine />}
      title="Draft the answers"
      kind="Model"
      tone={tone}
      size={size}
      status={status === "none" ? undefined : status}
      selected={state === "selected"}
      disabled={state === "disabled"}
    />
  );
}
