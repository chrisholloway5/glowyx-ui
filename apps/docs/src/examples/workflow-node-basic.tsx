import { WorkflowNode } from "glowyx-ui";
import { Mail } from "lucide-react";

export default function WorkflowNodeBasic() {
  return <WorkflowNode icon={<Mail />} title="Read the new mail" kind="Trigger" tone="primary" />;
}
