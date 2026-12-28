import { WorkflowNode, WorkflowNodeFooter } from "glowyx-ui";
import { BookOpen, Calendar, Mail, PenLine, Search, Send, UserCheck } from "lucide-react";

const at = "2026-12-24T09:00:00Z";

export default function WorkflowNodeStates() {
  return (
    <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
      <WorkflowNode icon={<Mail />} title="Read the new email" kind="Trigger" status="done">
        <WorkflowNodeFooter startedAt={at} endedAt="2026-12-24T09:00:02Z">
          14 emails
        </WorkflowNodeFooter>
      </WorkflowNode>
      <WorkflowNode icon={<PenLine />} title="Draft the answers" kind="Model" status="running">
        <WorkflowNodeFooter>5 of 14</WorkflowNodeFooter>
      </WorkflowNode>
      <WorkflowNode
        icon={<UserCheck />}
        title="Look over the drafts"
        kind="Person"
        status="waiting"
      >
        <WorkflowNodeFooter>2 drafts to read</WorkflowNodeFooter>
      </WorkflowNode>
      <WorkflowNode
        icon={<Search />}
        title="Look up the order"
        kind="Tool"
        error="The shop didn't answer within 30 seconds. The step was tried three times. Look whether its key is still valid."
      >
        <WorkflowNodeFooter startedAt={at} endedAt="2026-12-24T09:01:30Z">
          No result
        </WorkflowNodeFooter>
      </WorkflowNode>
      <WorkflowNode icon={<Send />} title="Send them" kind="Tool" status="pending">
        <WorkflowNodeFooter />
      </WorkflowNode>
      <WorkflowNode icon={<Calendar />} title="Note the dates" kind="Tool" status="stopped">
        <WorkflowNodeFooter startedAt={at} endedAt="2026-12-24T09:00:41Z">
          3 of 5
        </WorkflowNodeFooter>
      </WorkflowNode>
      <WorkflowNode icon={<BookOpen />} title="Keep a copy" kind="Tool" disabled>
        <WorkflowNodeFooter />
      </WorkflowNode>
    </div>
  );
}
