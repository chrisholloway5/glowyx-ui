import type {
  TaskTrayItemOwnProps,
  TaskTrayLabels,
  TaskTrayOwnProps,
  TaskTrayProviderProps,
  TaskTrayRunOptions,
  TaskTrayTask,
  UseTaskTrayReturn,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const provider: PropDocs<TaskTrayProviderProps> = {
  concurrency: {
    type: "number",
    default: "3",
    description: "How many tasks of run are at work at the same time. The others wait their turn.",
  },
  warnOnLeave: {
    type: "boolean",
    default: "true",
    description: "Lets the browser ask before the tab is closed while run is at work.",
  },
  children: { type: "ReactNode", description: "The whole app, with one TaskTray in it." },
};

const hook: PropDocs<UseTaskTrayReturn> = {
  run: {
    type: "(task, work, options?) => Promise<Result>",
    description:
      "Adds a task, calls work({ signal, onProgress }) when it is its turn, and follows it. The promise has the result, also after a second try, and rejects when the row is taken away. Nobody has to catch it.",
  },
  add: {
    type: "(task) => string",
    description: "Adds a task that something else does, such as a server. Returns its id.",
  },
  update: {
    type: "(id: string, change) => void",
    description: "Changes a task. One that isn't there any more is left alone.",
  },
  remove: {
    type: "(id: string) => void",
    description: "Takes a task away. If run is still at it, it is stopped.",
  },
  clearDone: { type: "() => void", description: "Takes away all that are done or cancelled." },
  tasks: {
    type: "readonly TaskTrayTask[]",
    description:
      "All tasks, the oldest first. The list changes with a status or a text, but not with each step of progress.",
  },
};

const options: PropDocs<TaskTrayRunOptions> = {
  cancelable: { type: "boolean", default: "true", description: "Whether people can stop it." },
  retry: {
    type: "boolean",
    default: "true",
    description:
      "Whether people can try it again when it has failed. With false the promise rejects at once.",
  },
  onDone: {
    type: "(result) => void",
    description: "Called with the result, also when the page that began it is gone.",
  },
  action: {
    type: "(result) => { label: string; onClick: () => void }",
    description: 'A button for the finished task, such as "Open", made from its result.',
  },
};

const task: PropDocs<TaskTrayTask> = {
  title: {
    type: "string",
    description:
      "What it is, such as a file's name. When it is too long, its middle is cut. Required.",
  },
  detail: { type: "string", description: "What else there is to say, such as a size." },
  icon: { type: "ReactNode", description: "A picture at the start of the row." },
  group: {
    type: "string",
    description:
      'What the tasks have in common, as a verb: with "Uploading" the head says "Uploading 12 of 40".',
  },
  action: {
    type: "{ label: string; onClick: () => void }",
    description: "A button that the row has once the task is done.",
  },
  id: { type: "string", description: "Given by add, or by you if your server has one." },
  status: {
    type: '"waiting" | "running" | "paused" | "done" | "failed" | "canceled"',
    default: '"running"',
    description: "How it stands. run keeps it by itself.",
  },
  progress: {
    type: "number | null",
    default: "null",
    description: "From 0 to 100, or null when nobody knows how far it is.",
  },
  error: { type: "string", description: "Why it failed, for people to read." },
  onCancel: {
    type: "() => void",
    description: "Stops it. Without it the row has no cross while the task is at work.",
  },
  onRetry: { type: "() => void", description: "Tries it again after it has failed." },
};

const tray: PropDocs<TaskTrayOwnProps> = {
  position: {
    type: '"bottom-end" | "bottom-start" | "static"',
    default: '"bottom-end"',
    description:
      "The corner of the window it stands in, in the reading direction. static leaves the place to you.",
  },
  open: {
    type: "boolean",
    description: "Whether the list shows, and not only the head. Use with onOpenChange.",
  },
  defaultOpen: {
    type: "boolean",
    description: "Whether it shows when the first task comes. Default: true, but false on a phone.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Called when somebody folds it, and when it folds by itself after all is done.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "Rows of 40 or 48px." },
  label: { type: "string", default: '"Tasks"', description: "The name of the region." },
  header: {
    type: "ReactNode",
    description: "The head. Default: a TaskTrayHeader. Its children stand before the cross.",
  },
  labels: {
    type: "Partial<TaskTrayLabels>",
    description: "The words that the tray writes itself. See the last table.",
  },
};

const item: PropDocs<TaskTrayItemOwnProps> = {
  task: { type: "TaskTrayTask", description: "The task to draw. Required." },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "40 or 48px high. The small one has a second line only when it has failed.",
  },
  onRemove: {
    type: "() => void",
    description: "Takes the row away. Without it a finished task has no cross.",
  },
  labels: { type: "Partial<TaskTrayLabels>", description: "The words of the row." },
};

const labels: PropDocs<TaskTrayLabels> = {
  working: {
    type: "(sum: TaskTraySum) => string",
    default: '"Uploading 12 of 40"',
    description: "The head while something is at work. For a single task, its title.",
  },
  finished: {
    type: "(sum: TaskTraySum) => string",
    default: '"2 failed, 38 done"',
    description: "The head when nothing is.",
  },
  started: {
    type: "(count: number, title: string) => string",
    default: '"40 tasks started"',
    description: "Said to screen readers.",
  },
  failed: {
    type: "(title: string, error?: string) => string",
    default: '"report.pdf failed: The connection was lost"',
    description: "Said to screen readers.",
  },
  doneGroup: {
    type: "(count: number) => string",
    default: '"38 done"',
    description: "The row that stands for more than ten finished tasks.",
  },
  status: {
    type: "Record<TaskTrayStatus, string>",
    default: '"Waiting", "Running" …',
    description: "The second line of a row that has nothing else to say.",
  },
  cancel: {
    type: "(title: string) => string",
    default: '"Cancel report.pdf"',
    description: "The name of the cross while a task is at work.",
  },
  remove: {
    type: "(title: string) => string",
    default: '"Remove report.pdf"',
    description: "The name of the cross once it is over.",
  },
  retry: { type: "string", default: '"Try again"', description: "The button of a failed task." },
  close: { type: "string", default: '"Close"', description: "The cross in the head." },
  stopTitle: {
    type: "(count: number) => string",
    default: '"Stop 3 tasks?"',
    description: "Asked when it is closed while something runs.",
  },
  stopDescription: {
    type: "string",
    default: '"What isn\'t finished will be lost."',
    description: "The sentence under it.",
  },
  stop: { type: "string", default: '"Stop"', description: "The button that stops them." },
  keep: { type: "string", default: '"Keep going"', description: "The other one." },
};

export default {
  kind: "component",
  id: "task-tray",
  title: "Task Tray",
  description: "Uploads, exports and other work that goes on in a corner while people move about.",
  category: "feedback",
  keywords: [
    "upload manager",
    "background tasks",
    "job queue",
    "download manager",
    "progress panel",
    "transfer list",
  ],
  imports: ["TaskTray", "TaskTrayProvider"],
  usage:
    "// In the root layout, above all that changes with the page.\n<TaskTrayProvider>\n  <main>Your pages</main>\n  <TaskTray />\n</TaskTrayProvider>",
  examples: ["task-tray-uploads", "task-tray-failing", "task-tray-export", "task-tray-navigation"],
  picture: { example: "task-tray-export", press: "Export the orders" },
  exampleTitles: {
    "task-tray-uploads": "Files, three at a time",
    "task-tray-failing": "One of five fails",
    "task-tray-export": "Work of a server",
    "task-tray-navigation": "Through a change of page",
  },
  notes: [
    {
      id: "run",
      title: "Work of the page",
      text: "Give `run` a function. Pass its `signal` to your request, so that the cross stops it, and tell `onProgress` how far it is. The message of an error that it throws stands in the row, so write it for people.",
      code: 'const { run } = useTaskTray();\n\nrun({ title: file.name, group: "Uploading" }, ({ signal, onProgress }) =>\n  upload(file, { signal, onProgress }),\n);',
    },
    {
      id: "server",
      title: "Work of a server",
      text: "`add` a task with the server's own id, and `update` it when the server reports. After a reload, add what still runs again. The same id twice is one row.",
    },
    {
      id: "leaving",
      title: "What a reload ends",
      text: "The work of `run` lives as long as the tab. It goes on while your router changes the page, but a reload or a closed tab ends it. The browser asks first, and `warnOnLeave={false}` turns that off. What must not be lost belongs on a server.",
    },
  ],
  props: [
    { component: "TaskTrayProvider", rows: provider },
    {
      component: "TaskTray",
      rows: tray,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any section attribute. More on render in",
      },
    },
    { component: "useTaskTray", rows: hook },
    { component: "The options of run", rows: options },
    { component: "TaskTrayTask", rows: task },
    {
      component: "TaskTrayItem",
      rows: item,
      inherits: { ...renderNote("div"), text: "Also takes any li attribute. More on render in" },
    },
    {
      component: "TaskTrayHeader",
      rows: {
        children: { type: "ReactNode", description: "Buttons of your own, before the cross." },
      },
      inherits: renderNote("div"),
    },
    { component: "labels", rows: labels },
  ],
  // The rows. A whole tray, open, folded and done, is in the examples.
  variants: {
    axes: {
      status: ["waiting", "running", "paused", "done", "failed", "canceled"],
      size: ["sm", "md"],
    },
  },
  keyboard: [
    { keys: "Enter or Space", action: "On the head, folds or opens the list." },
    { keys: "Tab", action: "Goes on through the buttons of the rows." },
  ],
  accessibility:
    "A region named by its label. It takes no focus when it comes. The button that folds it says how all tasks stand. Each task at work is a progress bar named by its title. Screen readers hear that tasks have started, each failure with its title, and once that all is done, never a percentage. When a row goes, the focus moves to the next one, and when the tray goes, back to where it was.",
  motion:
    "The rings and the bar move to their new length, and a ring closes into a tick. With reduced motion on, nothing moves.",
  size: {
    limit: 6000,
    why: "It holds the queue with cancelling and trying again, the sum of all tasks, the spoken news, the head and the rows.",
  },
  variables: [
    {
      name: "--glowyx-task-tray-width",
      default: "22rem",
      description: "How wide it is.",
    },
    {
      name: "--glowyx-task-tray-radius",
      type: "radius",
      default: "var(--glowyx-radius-popup, var(--radius))",
      description: "The corner.",
    },
    {
      name: "--glowyx-task-tray-list-height",
      default: "20rem",
      description: "The most height of the tasks before they scroll.",
      part: "task-tray-body",
    },
  ],
} as const satisfies Item;
