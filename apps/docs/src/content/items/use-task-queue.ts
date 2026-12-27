import type { UseTaskQueueOptions, UseTaskQueueReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseTaskQueueOptions<unknown, unknown>> = {
  atOnce: {
    type: "number",
    default: "1",
    description: "How many jobs run at a time. May change while they run.",
  },
  pause: {
    type: "number",
    default: "0",
    description: "The milliseconds a place stays empty between two jobs.",
  },
  tries: {
    type: "number",
    default: "0",
    description: "How many more times to try a job after a failure.",
  },
  getId: {
    type: "(job) => string",
    description:
      "An id of your own. A job that waits or runs is not added again. Default: a number.",
  },
  stopOnError: {
    type: "boolean",
    default: "false",
    description: "Pauses the queue after a job has failed.",
  },
  onDone: {
    type: "(results) => void",
    description:
      "Called when nothing waits or runs any more, with the jobs that ended since the last call. Not after stop() or clear() of all.",
  },
};

const rows: PropDocs<UseTaskQueueReturn<unknown, unknown>> = {
  add: {
    type: "(jobs: Job | Job[]) => void",
    description: "Puts jobs at the end.",
  },
  tasks: {
    type: '{ id, job, status: "waiting" | "running" | "done" | "failed" | "stopped", progress?, result?, error? }[]',
    description: "Every job, in the order of its turn.",
  },
  progress: {
    type: "number",
    description: "How far all are, from 0 to 100. Stopped ones don't count.",
  },
  running: {
    type: "boolean",
    description: "Whether a job runs, or waits in a queue that isn't paused.",
  },
  paused: {
    type: "boolean",
    description: "Whether it starts nothing new.",
  },
  pause: {
    type: "() => void",
    description: "Starts nothing new. What runs goes on to its end.",
  },
  resume: {
    type: "() => void",
    description: "Goes on.",
  },
  stop: {
    type: "(id?) => void",
    description: "Stops one job, or all that wait and run.",
  },
  retry: {
    type: "(id?) => void",
    description: "Lets one failed or stopped job wait again, or all of them.",
  },
  move: {
    type: "(id, to: number) => void",
    description: "Moves a job to another place in the list.",
  },
  clear: {
    type: "(id?) => void",
    description: "Takes one job out, or all of them. What runs is stopped.",
  },
};

export default {
  kind: "hook",
  id: "use-task-queue",
  title: "useTaskQueue",
  description: "Works through many jobs, a few at a time, with pause, order and another try.",
  category: "hooks",
  keywords: [
    "job queue",
    "concurrency limit",
    "batch processing",
    "bulk actions",
    "background tasks",
    "rate limit",
  ],
  imports: ["Button", "useTaskQueue"],
  usage:
    'export function Resize({ names }: { names: string[] }) {\n  const { add, progress } = useTaskQueue(async (name: string, { signal }) => {\n    await fetch("/api/resize?name=" + encodeURIComponent(name), { method: "POST", signal });\n  });\n\n  return <Button onClick={() => add(names)}>Resize: {Math.round(progress)} %</Button>;\n}',
  clientUsage: true,
  examples: ["use-task-queue-basic", "use-task-queue-three-at-once"],
  exampleTitles: { "use-task-queue-three-at-once": "Three at a time" },
  notes: [
    {
      id: "show",
      title: "It shows nothing",
      text: "Draw the list yourself, or take Task Tray where the jobs should stay in sight across pages.",
    },
    {
      id: "leave",
      title: "Nothing outlives the page",
      text: "What runs is aborted when the component goes, and a new load begins with an empty queue. For what has to arrive, take useOutbox.",
    },
    {
      id: "stop",
      title: "Heed the signal",
      text: "A job that ignores signal runs to its end; its answer then counts for nothing.",
    },
    {
      id: "often",
      title: "Progress is drawn once a frame",
      text: "onProgress may be called as often as you like. The list is drawn at most once a frame.",
    },
  ],
  signature:
    "useTaskQueue<Job, Result>(run: (job: Job, context: TaskRunContext) => Promise<Result> | Result, options?: UseTaskQueueOptions<Job, Result>): UseTaskQueueReturn<Job, Result>",
  parameters: {
    run: {
      type: "(job, { signal, onProgress }) => Promise<Result> | Result",
      description: "Does one job. onProgress takes 0 to 100. Reject when it fails.",
    },
    "options.atOnce": options.atOnce,
    "options.pause": options.pause,
    "options.tries": options.tries,
    "options.getId": options.getId,
    "options.stopOnError": options.stopOnError,
    "options.onDone": options.onDone,
  },
  returns: {
    type: "UseTaskQueueReturn<Job, Result>",
    description: "The jobs, how far they are, and what steers them.",
    rows,
  },
  accessibility:
    "The hook draws nothing and says nothing. Show each job's state in words, say in a live region when all are done, and keep a button in place when the state of its job changes, so that the focus stays.",
} as const satisfies Item;
