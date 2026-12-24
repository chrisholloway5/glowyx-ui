import {
  CheckIcon,
  CircleDashedIcon,
  HandIcon,
  LoaderCircleIcon,
  type LucideIcon,
  SquareIcon,
  XIcon,
} from "lucide-react";

/** Where a conversation is: ready for a question, sent, being answered, or broken off by an error. */
export type ChatStatus = "idle" | "submitted" | "streaming" | "error";

/** Where one piece of work is, such as an answer or a tool. `waiting`: it needs a person to go on. */
export type RunStatus = "pending" | "running" | "waiting" | "done" | "error" | "stopped";

/** An icon for each state. It never stands alone: the word goes beside it, or into the page unseen. */
export const runStatusIcons: Readonly<Record<RunStatus, LucideIcon>> = {
  pending: CircleDashedIcon,
  running: LoaderCircleIcon,
  waiting: HandIcon,
  done: CheckIcon,
  error: XIcon,
  stopped: SquareIcon,
};

/**
 * The classes of each icon: its colour, and the turning of the one that runs, which keeps still with
 * reduced motion. Only what asks for somebody stands out. Each has 3:1 on the page and on a card.
 */
export const runStatusIconClasses: Readonly<Record<RunStatus, string>> = {
  pending: "text-muted-foreground",
  running: "animate-spin text-muted-foreground motion-reduce:animate-none",
  // Yellow has 1.6:1 on white, so it is a darker amber in light mode.
  waiting:
    "text-[color-mix(in_oklab,--theme(--color-warning)_calc(65%_+_35%_*_var(--glow-dark,0)),--theme(--color-warning-foreground))]",
  done: "text-muted-foreground",
  error: "text-destructive",
  stopped: "text-muted-foreground",
};

/** The word for each state, in English. */
export const runStatusLabels: Readonly<Record<RunStatus, string>> = {
  pending: "Pending",
  running: "Running",
  waiting: "Waiting for you",
  done: "Done",
  error: "Failed",
  stopped: "Stopped",
};

/**
 * The state a word from the network stands for, `"pending"` for one that isn't known. The three
 * records have nothing for such a word, and React fails on an icon that isn't there.
 */
export function toRunStatus(status: string | null | undefined): RunStatus {
  return typeof status === "string" && Object.hasOwn(runStatusLabels, status)
    ? (status as RunStatus)
    : "pending";
}

/** Whether there is more to come: it is pending, it runs, or it waits for somebody. */
export function isActive(status: RunStatus): boolean {
  const known = toRunStatus(status);
  return known === "pending" || known === "running" || known === "waiting";
}
