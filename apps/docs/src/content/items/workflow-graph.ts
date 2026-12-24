import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "workflow-graph",
  title: "Workflow graph",
  description: "The sums behind a workflow: placing steps, the path of a joint, the nearest step.",
  exports: [
    "ArrangeWorkflowOptions",
    "EdgePath",
    "EdgePathOptions",
    "NearestStepOptions",
    "WorkflowBox",
    "WorkflowJoint",
    "WorkflowSide",
    "WorkflowState",
    "WorkflowStep",
    "arrangeWorkflow",
    "edgePath",
    "nearestStep",
  ],
} as const satisfies Item;
