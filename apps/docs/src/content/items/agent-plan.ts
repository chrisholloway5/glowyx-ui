import type { AgentPlanItemOwnProps, AgentPlanOwnProps, AgentPlanTask } from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const status =
  '"pending" | "running" | "waiting" | "done" | "error" | "stopped" | "skipped"' as const;

const root: PropDocs<AgentPlanOwnProps> = {
  items: {
    type: "AgentPlanTask[]",
    description:
      "The tasks. Give each the same id whenever the plan is rewritten: one that is missing from a running plan then stays, crossed out as skipped.",
  },
  defaultItems: {
    type: "AgentPlanTask[]",
    description: "The tasks at the start, when the component keeps them.",
  },
  onItemsChange: {
    type: "(items: readonly AgentPlanTask[]) => void",
    description: "Runs when somebody changes a title, or adds, moves or removes a task.",
  },
  status: {
    type: '"draft" | "running" | "done"',
    description: "Where the plan is. Default: done once every task is, else running.",
  },
  editable: {
    type: "boolean",
    default: "false",
    description:
      "Lets people change what hasn't begun: all of a draft, and the pending tasks of a running plan.",
  },
  onApprove: {
    type: "(items: readonly AgentPlanTask[]) => unknown",
    description:
      "Shows a Start button on a draft, and gets the tasks that have a title. A promise keeps the button busy; if it rejects, its message shows.",
  },
  variant: {
    type: '"card" | "bar"',
    default: '"card"',
    description: "A card, or one line over the prompt that opens upwards.",
  },
  open: { type: "boolean", description: "Whether the tasks show. Use it with onOpenChange." },
  defaultOpen: {
    type: "boolean",
    description: "Whether they show at the start. Default: true for a card, false for a bar.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Runs when the tasks are folded or opened.",
  },
  label: {
    type: "string",
    default: '"Plan"',
    description: "The name of the plan, which its header shows.",
  },
  limit: {
    type: "number",
    default: "7",
    description: "A longer plan shows so many tasks round the present one. A draft shows all.",
  },
  labels: {
    type: "Partial<AgentPlanLabels>",
    description:
      "The words, for another language: count, tasks, status, again, allDone, finished, skipped, showEarlier, hideEarlier, showLater, hideLater, start, failed, add, unnamed, title, moveUp, moveDown, remove, moved and removed.",
  },
};

const task: PropDocs<AgentPlanTask> = {
  id: { type: "string", description: "By it the task is known again in the next plan." },
  title: { type: "string", description: "What will be done." },
  status: { type: status, description: "Where it is." },
  note: { type: "ReactNode", description: "What there is to say about it, in a few words." },
  items: { type: "AgentPlanTask[]", description: "What it is made of. Not counted." },
};

const item: PropDocs<AgentPlanItemOwnProps> = {
  title: { type: "ReactNode", description: "What will be done." },
  status: { type: status, default: '"pending"', description: "Where it is." },
  note: { type: "ReactNode", description: "What there is to say about it, in a few words." },
  again: {
    type: "boolean",
    default: "false",
    description: "Whether it was finished and has begun anew.",
  },
  children: {
    type: "ReactNode",
    description: "What stands below it, such as a list of its own parts.",
  },
};

export default {
  kind: "component",
  id: "agent-plan",
  title: "Agent Plan",
  description:
    "The tasks an agent means to do, ticked off as it goes, for people to check or change.",
  category: "ai",
  keywords: [
    "todo list",
    "task list",
    "agent tasks",
    "plan mode",
    "checklist",
    "approve a plan",
    "progress of an agent",
  ],
  imports: ["AgentPlan"],
  usage:
    'const items = [\n  { id: "read", title: "Read the notes", status: "done" },\n  { id: "write", title: "Write a summary", status: "running" },\n  { id: "send", title: "Send it", status: "pending" },\n] as const;\n\nexport function Plan() {\n  return <AgentPlan label="Summary of the week" items={items} />;\n}',
  examples: ["agent-plan-basic", "agent-plan-draft", "agent-plan-bar", "agent-plan-replanned"],
  exampleTitles: {
    "agent-plan-draft": "Change the plan, then start it",
    "agent-plan-bar": "Over the prompt",
    "agent-plan-replanned": "A plan that changes on the way",
  },
  notes: [
    {
      id: "rewritten",
      title: "Plans that are rewritten",
      text: "Pass each new plan as `items` and keep the `id` of a task that stays. A task that is missing from the next plan isn't lost: it is crossed out as skipped, or stays done if it was. One that was finished and begins anew says so. Skipped tasks aren't counted. For another plan altogether, change the `key`.",
    },
    {
      id: "draft",
      title: "Drafts",
      text: 'With `status="draft"` and `editable` people change the titles, and add, move and remove tasks. `onApprove` gets the tasks as they are then, without those that have no title. Set `status` to `"running"` when your agent begins. While it runs, what hasn\'t begun can still be changed, so read the items again before each task.',
    },
    {
      id: "bar",
      title: "The bar",
      text: "Put it right above a prompt, a little narrower than that. When all is done it says so for five seconds and folds away, but not while it is open, pointed at or has the focus. One that is drawn with a finished plan stays, so leave it out of an old conversation.",
    },
    {
      id: "parts",
      title: "The parts",
      text: "Without children it draws AgentPlanHeader, AgentPlanList and AgentPlanActions. Compose them yourself to add buttons beside Start, or to draw AgentPlanItems of your own in the list. The count needs `items`.",
      code: '<AgentPlan status="draft" items={items} onApprove={start}>\n  <AgentPlanHeader />\n  <AgentPlanList />\n  <AgentPlanActions>\n    <Button size="sm" variant="outline" onClick={askAgain}>\n      Plan again\n    </Button>\n  </AgentPlanActions>\n</AgentPlan>',
    },
  ],
  props: [
    {
      component: "AgentPlan",
      rows: root,
      inherits: {
        text: "Also takes every prop of",
        label: "Base UI's Collapsible.Root",
        href: baseUi("collapsible"),
      },
    },
    { component: "AgentPlanTask", rows: task },
    { component: "AgentPlanItem", rows: item },
  ],
  variants: {
    axes: {
      variant: ["card", "bar"],
      status: ["draft", "running", "done"],
      editable: ["off", "on"],
    },
    except: [
      {
        when: { status: ["done"], editable: ["on"] },
        why: "Nothing is left to change once all is done.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter, Space", action: "On the header: folds or opens the tasks." },
    { keys: "Enter", action: "In a task's field: adds a task below it." },
    {
      keys: "Backspace",
      action: "In an empty field: removes the task and goes to the one before.",
    },
    { keys: "Tab", action: "Goes to a task's field, its two arrows and its remove button." },
  ],
  accessibility:
    "An ordered list in which each task has its state in words, and a named progress bar. There are no checkboxes, since nobody can tick them. In a draft each task is a text field, and the buttons beside it name the task they move or remove. The arrows do what dragging does, keep the focus and say the new place. Finished and skipped tasks are announced politely, once.",
  motion:
    "The ring of a running task turns, and the bar folds away in 150 milliseconds. With reduced motion the ring stands still and nothing slides.",
  size: {
    limit: 5600,
    why: "It is a list to read, an editor with adding, moving and removing, and a bar over the prompt.",
  },
  variables: [
    {
      name: "--glowyx-agent-plan-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the card, or of the bar over a field.",
    },
    {
      name: "--glowyx-agent-plan-list-height",
      default: "18rem",
      description: "The most height of the steps in a `bar` before they scroll.",
      part: "scroll-box",
    },
  ],
} as const satisfies Item;
