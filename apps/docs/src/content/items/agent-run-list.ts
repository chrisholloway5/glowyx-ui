import type {
  AgentRunActionsOwnProps,
  AgentRunListOwnProps,
  AgentRunOwnProps,
  AgentRunStatusOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const listProps: PropDocs<AgentRunListOwnProps> = {
  label: {
    type: "string",
    description: "Required. The name of the list, for screen readers.",
  },
  layout: {
    type: '"list" | "grid"',
    default: '"list"',
    description: "Rows on one card, or a card for each run, side by side from 18rem on.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The room in a row." },
  sort: {
    type: '"attention" | "none"',
    default: '"none"',
    description:
      "attention puts first what waits for somebody, then what failed, runs and is done. Nothing moves while the pointer or the focus is in the list.",
  },
  value: {
    type: "string | null",
    description: "The run that is open beside the list, when you keep it yourself.",
  },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "The run that is open at first.",
  },
  onValueChange: {
    type: "(value: string) => void",
    description: "Called when somebody opens a run. With it, or a value, the titles are buttons.",
  },
  staleAfter: {
    type: "number",
    default: "60000",
    description: "After how many milliseconds without news a running one says so.",
  },
  locale: { type: "Intl.LocalesArgument", description: "The language of the figures." },
  labels: {
    type: "Partial<AgentRunListLabels>",
    description:
      "The words it writes itself: status, stopping, noNews, tokens, progress, helpers, needsYou, failed, stop, retry and answer.",
  },
  children: {
    type: "ReactNode",
    description:
      "AgentRuns. What isn't one, such as an EmptyState, shows only while there are none.",
  },
};

const runProps: PropDocs<AgentRunOwnProps> = {
  value: {
    type: "string",
    description: "Required. Its id, which no other run in the list has.",
  },
  title: {
    type: "string",
    description: "Required. What it was asked to do, in a few words.",
  },
  status: {
    type: '"pending" | "running" | "waiting" | "done" | "error" | "stopped"',
    description: "Required. Where it stands. waiting is for a person, not for another agent.",
  },
  agent: { type: "string", description: "Who does it." },
  activity: {
    type: "string",
    description: "What it does now, or what it waits for. A new text shows at most once a second.",
  },
  progress: {
    type: "number | null",
    description: "How far it is, from 0 to 100. Leave it out when nobody knows: there is no bar.",
  },
  startedAt: {
    type: "Date | number | string | null",
    description: "When it began. A text is an ISO time with its zone.",
  },
  endedAt: {
    type: "Date | number | string | null",
    description: "When it ended. The time then stands still, on a page that is opened later too.",
  },
  updatedAt: {
    type: "Date | number | string | null",
    description:
      "When something last came from it. Without it, that is when its status, activity, progress or tokens last changed on this page.",
  },
  result: {
    type: "ReactNode",
    description: "What came out, in one line. Shown once it is done or stopped.",
  },
  error: { type: "ReactNode", description: "Why it failed." },
  model: { type: "string", description: "The model it uses. It gets a Model Mark." },
  tokens: { type: "number | null", description: "How many tokens it has used." },
  parentId: {
    type: "string | null",
    description: "The value of the run that started it. It stands under that one.",
  },
  href: { type: "string", description: "The page of the run. Its title is then a link." },
  render: {
    type: "ReactElement | ((props, state) => ReactElement)",
    description: "The link of your router for the title.",
  },
  children: { type: "ReactNode", description: "AgentRunActions, at the end of the row." },
};

const actionProps: PropDocs<AgentRunActionsOwnProps> = {
  onStop: {
    type: "() => unknown",
    description:
      "Stops the run. The button is there while it goes on, and says Stopping until status changes or the promise you return rejects.",
  },
  onRetry: {
    type: "() => unknown",
    description: "Starts it again. The button is there once it failed or was stopped.",
  },
  onAnswer: {
    type: "() => unknown",
    description: "Brings up what it asks. The button is there while it waits.",
  },
};

const statusProps: PropDocs<AgentRunStatusOwnProps> = {
  status: {
    type: "RunStatus",
    description: "Required. Where the run stands. A word that isn't known counts as pending.",
  },
  label: { type: "string", description: "The word for it, in place of the usual one." },
  showLabel: {
    type: "boolean",
    default: "true",
    description: "Whether the word is seen. Screen readers have it either way.",
  },
};

export default {
  kind: "component",
  id: "agent-run-list",
  title: "Agent Run List",
  description: "Agents at work side by side: what each does, how far it is, and who waits for you.",
  category: "ai",
  keywords: [
    "background agents",
    "parallel tasks",
    "subagents",
    "job list",
    "task queue",
    "agent status",
    "runs",
  ],
  imports: ["AgentRun", "AgentRunActions", "AgentRunList"],
  usage:
    'export function Agents() {\n  return (\n    <AgentRunList label="Agents" sort="attention">\n      <AgentRun value="1" title="Check the invoices" status="running" activity="Reads number 0381">\n        <AgentRunActions onStop={() => console.log("Stop 1")} />\n      </AgentRun>\n      <AgentRun value="2" title="Write up the meeting" status="done" result="Two pages" />\n    </AgentRunList>\n  );\n}',
  clientUsage: true,
  examples: [
    "agent-run-list-basic",
    "agent-run-list-grid",
    "agent-run-list-helpers",
    "agent-run-list-with-detail",
    "agent-run-list-in-a-popover",
  ],
  exampleTitles: {
    "agent-run-list-basic": "Who needs you comes first",
    "agent-run-list-grid": "Cards side by side",
    "agent-run-list-helpers": "Agents with helpers",
    "agent-run-list-with-detail": "One of them open beside the list",
    "agent-run-list-in-a-popover": "Behind a button",
  },
  notes: [
    {
      id: "own-row",
      title: "A row of your own",
      text: "The list reads `value`, `title`, `status` and `parentId` from its children, to sort them and to tell who waits. If you wrap AgentRun in a component of your own, give that component the same four props and pass them on.",
      code: '<AgentRunList label="Agents">\n  {runs.map((run) => (\n    <JobRow key={run.id} value={run.id} title={run.title} status={run.status} />\n  ))}\n</AgentRunList>',
    },
    {
      id: "helpers",
      title: "Agents that start others",
      text: "Give a helper the `value` of its parent as `parentId`. It stands under that one, wherever it is among the children. Once all helpers of a run are done they fold up, and people can fold them before. If one of them then waits for somebody, the closed line says so.",
    },
    {
      id: "stopping",
      title: "Stopping takes a while",
      text: "After a press on Stop the row says Stopping, and goes on saying it until you change `status`: an agent may have to finish a step first. Return a promise from `onStop` and let it reject if the run couldn't be stopped. The button is then free again.",
    },
    {
      id: "silence",
      title: "When nothing comes any more",
      text: "A running agent that has sent nothing for a minute says so in its row, and isn't declared dead. Pass `updatedAt` from your server, so that this is right on a page that was just opened. `staleAfter` sets another time, and `Infinity` turns it off.",
    },
    {
      id: "progress",
      title: "How far it is",
      text: "Pass `progress` only when you know it, such as 14 of 22 pages. Most agents don't know how much is left. Their row then has no bar, and `activity` says what they do.",
    },
  ],
  props: [
    { component: "AgentRunList", rows: listProps, inherits: renderNote("div") },
    { component: "AgentRun", rows: runProps },
    { component: "AgentRunActions", rows: actionProps, inherits: renderNote("div") },
    { component: "AgentRunStatus", rows: statusProps, inherits: renderNote("span") },
  ],
  variants: {
    axes: {
      layout: ["list", "grid"],
      size: ["sm", "md"],
      status: ["pending", "running", "waiting", "done", "error", "stopped"],
    },
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Goes to the title of each run that can be opened, and to its buttons.",
    },
    { keys: "Enter", action: "Opens the run, or does what the button says." },
    { keys: "Space", action: "Does the same on a button." },
  ],
  accessibility:
    "A list with a name. Each title is followed by the state in words, and is the button or the link that opens the run, with aria-current on the open one. The buttons are named with their run, such as Stop Check the invoices. When a run begins to wait for somebody or fails, a screen reader says so, whatever has the focus. Progress and results aren't announced. When the last button of a run goes while it has the focus, the title has it.",
  motion:
    "A light crosses the activity of a running one, and its icon turns. With reduced motion both stand still. The order changes at once, and never under the pointer.",
  size: {
    limit: 5600,
    why: "Sorting that holds still, helpers, silence and the buttons for each state are one list.",
  },
  variables: [
    {
      name: "--glowyx-agent-run-list-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of the frame, or of each card.",
      part: ["agent-run-list-items", "agent-run"],
    },
  ],
} as const satisfies Item;
