import type {
  WorkflowNodeFooterOwnProps,
  WorkflowNodeLabels,
  WorkflowNodeOwnProps,
  WorkflowPortOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, partsNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const nodeProps: PropDocs<WorkflowNodeOwnProps> = {
  title: { type: "string", description: "Required. What the step does, in a few words." },
  kind: {
    type: "string",
    description: 'Required. What sort of step it is, in a word: "Model", "Tool", "Condition".',
  },
  icon: {
    type: "ReactNode",
    description: "An icon for the sort of step, in the tile at the start.",
  },
  status: {
    type: '"pending" | "running" | "waiting" | "done" | "error" | "stopped"',
    description:
      "How far it is in a run. Without it no state is shown, as while the flow is being built.",
  },
  statusLabels: {
    type: "{ [status]: string }",
    description: "Your own words for the states. Those you leave out stay in English.",
  },
  error: {
    type: "ReactNode",
    description:
      "What went wrong. One line of it takes the place of the kind, and a press on it shows the rest.",
  },
  selected: { type: "boolean", default: "false", description: "Whether it is chosen." },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Leaves it out of a run. What is in it can still be used.",
  },
  tone: {
    type: '"default" | "primary" | "chart-1" | … | "chart-5"',
    default: '"default"',
    description: "The colour of the icon's tile. Give each sort of step its own.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "sm is 12rem wide, md 15rem. A width in className wins.",
  },
  actions: {
    type: "ReactNode",
    description: "What can be done with it: MenuItems, for a menu at the end of the header.",
  },
  header: {
    type: "ReactNode",
    default: "<WorkflowNodeHeader />",
    description:
      "The part on top. Pass a WorkflowNodeHeader with children to add something to its end.",
  },
  showPorts: {
    type: "boolean",
    default: "true",
    description: "Draws one way in and one way out where there are no WorkflowPorts of your own.",
  },
  labels: {
    type: "Partial<WorkflowNodeLabels>",
    description: "Your own words. Those you leave out stay in English. See the table below.",
  },
};

const footerProps: PropDocs<WorkflowNodeFooterOwnProps> = {
  startedAt: {
    type: "string | number | Date | null",
    description: "When the step began. The footer then says how long it has taken, or takes.",
  },
  endedAt: { type: "string | number | Date | null", description: "When it ended." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "For the time. Default: the visitor's own.",
  },
};

const portProps: PropDocs<WorkflowPortOwnProps> = {
  type: { type: '"in" | "out"', description: "Required. Whether joints arrive here or leave." },
  id: {
    type: "string",
    description:
      "Its name in your data, when a step has more than one of its type. It is written to data-port.",
  },
  label: {
    type: "string",
    description:
      'What the way is called, such as "Yes". At the start and at the end the port is then a row with this word in it.',
  },
  side: {
    type: '"start" | "end" | "top" | "bottom"',
    default: '"start" for in, "end" for out',
    description: "The edge it stands on.",
  },
  required: {
    type: "boolean",
    default: "false",
    description:
      "Whether the step can't run without a joint here. A canvas marks it once somebody tries.",
  },
  limit: { type: "number", description: "How many joints it takes. Default: any number." },
  joined: {
    type: "boolean",
    description: "Fills the dot, as for a port with a joint. Default: what the canvas knows.",
  },
  invalid: {
    type: "boolean",
    description: "Marks it as one that needs a joint. Default: what the canvas knows.",
  },
};

const labelRows: PropDocs<WorkflowNodeLabels> = {
  name: {
    type: "({ title, kind, state }) => string",
    default: "Sort the email, Model, Running",
    description: "The step's name for screen readers.",
  },
  disabled: {
    type: "string",
    default: "Left out",
    description: "The word for a step that is left out.",
  },
  actions: {
    type: "(title: string) => string",
    default: "Actions for Sort the email",
    description: "The name of the button that opens the menu.",
  },
  error: {
    type: "string",
    default: "What went wrong",
    description: "The name of the box that holds a whole error.",
  },
  in: { type: "string", default: "In", description: "A way in without a label." },
  out: { type: "string", default: "Out", description: "A way out without a label." },
  comesFrom: {
    type: "(port: string, steps: readonly string[]) => string",
    default: "In, comes from Read the email",
    description: "A way in and the steps before it.",
  },
  leadsTo: {
    type: "(port: string, steps: readonly string[]) => string",
    default: "Yes, leads to Send reply",
    description: "A way out and the steps after it.",
  },
  full: {
    type: "(name: string) => string",
    default: "…, takes no more",
    description: "Said of a port that has reached its limit.",
  },
  missing: {
    type: "(port: string) => string",
    default: "In, needs a joint",
    description: "Said of a required port that nothing is joined to.",
  },
};

export default {
  kind: "component",
  id: "workflow-node",
  title: "Workflow Node",
  description:
    "One step of a workflow, with its name, its state and the points where others join on.",
  category: "ai",
  keywords: ["workflow", "node", "flow editor", "automation", "pipeline step", "agent", "port"],
  imports: ["WorkflowNode"],
  usage:
    'export function Step() {\n  return <WorkflowNode title="Sort the email" kind="Model" status="running" />;\n}',
  examples: [
    "workflow-node-basic",
    "workflow-node-branches",
    "workflow-node-states",
    "workflow-node-with-fields",
    "workflow-node-as-a-list",
  ],
  exampleTitles: {
    "workflow-node-basic": "One way in and one out",
    "workflow-node-branches": "Yes and no, each with its port",
    "workflow-node-states": "Six states, and one left out",
    "workflow-node-with-fields": "Fields and a menu in the step",
    "workflow-node-as-a-list": "Steps to choose from",
  },
  notes: [
    {
      id: "ports",
      title: "Ports",
      text: "A step without a WorkflowPort gets one way in and one way out. As soon as you put in one of your own, only yours are drawn. With a `label` a port is a row, and the dot stays in line with it however its text wraps: put it straight into WorkflowNodeContent. Without one it is a dot in the middle of its edge.",
      code: '<WorkflowNodeContent>\n  <WorkflowPort type="in" />\n  <WorkflowPort id="yes" type="out" label="Yes" />\n  <WorkflowPort id="no" type="out" label="No" />\n</WorkflowNodeContent>',
    },
    {
      id: "size",
      title: "A state never changes the size",
      text: "The state stands beside the kind, and an error in its place, so that a flow doesn't shift while it runs. If a step will have a result, draw its WorkflowNodeFooter from the start: it is as high while it is empty.",
    },
    {
      id: "canvas",
      title: "Drawn or live",
      text: "By itself a step is a picture of a step, as in a list to choose from. Steps that people move and join need a canvas around them: that one listens to the header and the ports.",
    },
    {
      id: "button",
      title: "As a button",
      text: 'With `render={<button type="button" />}` the whole step can be pressed. It is then named by what stands in it, so give it no `actions`, no `error` and no fields.',
    },
  ],
  props: [
    { component: "WorkflowNode", rows: nodeProps, inherits: partsNote },
    { component: "WorkflowNodeFooter", rows: footerProps },
    { component: "WorkflowPort", rows: portProps },
    {
      component: "WorkflowNodeHeader, WorkflowNodeContent",
      rows: { render: renderRow, className: classNameRow },
    },
    { component: "labels", rows: labelRows },
  ],
  variants: {
    axes: {
      tone: ["default", "primary", "chart-1", "chart-2", "chart-3", "chart-4", "chart-5"],
      size: ["sm", "md"],
      status: ["none", "pending", "running", "waiting", "done", "error", "stopped"],
      state: ["default", "selected", "disabled"],
    },
    except: [
      {
        when: {
          state: ["disabled"],
          status: ["pending", "running", "waiting", "done", "error", "stopped"],
        },
        why: "A step that is left out of a run has no state in it.",
      },
    ],
  },
  accessibility:
    "A group named by its title, its kind and its state in words. A state is also an icon and a word on the step, and a missing joint a sign in the dot, so colour is never the only one to say it. The chosen step has aria-current. An error is a button that opens the whole of it. Ports are hidden from screen readers unless the step stands in a canvas. There each is named by where it leads. The area of a port is 24px wide and high.",
  motion:
    "While it runs, a light goes round the edge. It stands still with reduced motion, out of view, in a hidden tab and under Pause Motion.",
  size: {
    limit: 4000,
    why: "It draws the step, its joints and seven states, and opens the whole of an error.",
  },
  variables: [
    {
      name: "--glowyx-workflow-node-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner.",
    },
    {
      name: "--glowyx-workflow-node-width",
      default: "15rem",
      description: "How wide it is.",
    },
    {
      name: "--glowyx-workflow-node-pad",
      default: "0.75rem",
      description: "The space inside it.",
      part: "workflow-node-header",
    },
  ],
} as const satisfies Item;
