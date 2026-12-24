import type { TaskStatusIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const taskStatusIconProps: PropDocs<TaskStatusIconOwnProps> = {
  state: {
    type: '"idle" | "pending" | "success" | "warning" | "error" | "cancelled"',
    default: '"idle"',
    description: "How far the task is.",
  },
  value: {
    type: "number",
    description:
      "How much of a pending task is done, from 0 to 1: the ring fills instead of turning. Left out, or not a number, the ring turns.",
  },
  idle: {
    type: '"ring" | "dashed" | "none"',
    default: '"ring"',
    description:
      "What a task that waits looks like. With none the icon is empty and keeps its room.",
  },
  look: {
    type: '"line" | "solid"',
    default: '"line"',
    description: "solid fills the circle of a task that has ended and cuts the mark out of it.",
  },
  colored: {
    type: "boolean",
    default: "true",
    description:
      "Uses the status colours. false keeps the colour of the text around it, as inside a filled button.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "task-status-icon",
  title: "Task Status Icon",
  description: "One icon from waiting to working to done or failed.",
  category: "icons",
  keywords: ["status", "progress ring", "spinner to tick", "step", "job", "upload", "loading"],
  imports: ["TaskStatusIcon"],
  usage:
    'export function Import({ done }: { done: boolean }) {\n  return (\n    <p className="flex items-center gap-2">\n      <TaskStatusIcon state={done ? "success" : "pending"} />\n      {done ? "Imported" : "Importing"}\n    </p>\n  );\n}',
  examples: [
    "task-status-icon-basic",
    "task-status-icon-steps",
    "task-status-icon-progress",
    "task-status-icon-looks",
  ],
  notes: [
    {
      id: "one-element",
      title: "Keep it in its place",
      text: "The ring closes and the tick draws itself only when the same icon goes from one state to the next. Change `state` on one `TaskStatusIcon`, and don't show another one for each state.",
    },
    {
      id: "value",
      title: "Real progress",
      text: "Pass `value` from the start when you know it: an arc that turns has to jump to the top of the ring to become a figure. The figure itself belongs beside the icon, because nobody reads 40% from a ring of this size.",
    },
    {
      id: "summary",
      title: "Saying it aloud",
      text: 'The icon announces nothing. A page with twenty tasks needs one sentence in an element with role="status", such as "18 of 20 done", and not twenty voices.',
    },
  ],
  props: [{ component: "TaskStatusIcon", rows: taskStatusIconProps, inherits: svgNote }],
  variants: {
    axes: {
      state: ["idle", "pending", "success", "warning", "error", "cancelled"],
      look: ["line", "solid"],
      colored: [true, false],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
    },
    except: [
      {
        when: { state: ["idle", "pending"], look: ["solid"] },
        why: "Only a task that has ended is filled.",
      },
    ],
  },
  accessibility:
    "Hidden from screen readers, so put the state in words beside it. Where there is no room for a word, as in a narrow table, name it with label. Each state has a shape of its own, so nobody has to tell the colours apart.",
  motion:
    "While a task is pending, a quarter of the ring turns once a second. When it ends, the ring closes from where it is and the mark draws itself, in half a second; an error shakes once, by 2 units of 24. All of it is CSS, and nothing plays for a state the page opens with. With reduced motion nothing turns: a pending ring stands still with a gap in it, and changes are instant.",
  size: {
    limit: 1800,
    why: "It holds six drawings, two looks and the times of every change between them, and it stands in for a spinner and four status icons.",
  },
} as const satisfies Item;
