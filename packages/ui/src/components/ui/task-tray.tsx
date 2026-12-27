"use client";

import { cn } from "cn";
import { ChevronDownIcon, CirclePauseIcon, XIcon } from "lucide-react";
import {
  createContext,
  type FocusEvent,
  forwardRef,
  memo,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useLeaveGuard } from "../../hooks/use-leave-guard.js";
import { useMediaQuery } from "../../hooks/use-media-query.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useOverlayBody } from "../../hooks/use-overlay-body.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { edgeInsetStyle } from "../../lib/edge-inset.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { TaskStatusIcon } from "../icons/task-status-icon.js";
import { Button } from "./button.js";
import { ConfirmDialog } from "./confirm.js";
import { Progress } from "./progress.js";
import { Truncate } from "./truncate.js";

export type TaskTrayStatus = "waiting" | "running" | "paused" | "done" | "failed" | "canceled";

/** A button for what comes after a task, such as "Download" or "Open". */
export interface TaskTrayAction {
  label: string;
  onClick: () => void;
}

/** What a caller says about a task. */
export interface TaskTrayTaskInput {
  /** What it is, such as a file's name. When it is too long, its middle is cut. */
  title: string;
  /** What else there is to say, such as a size. */
  detail?: string | undefined;
  /** A picture at the start of the row. */
  icon?: ReactNode | undefined;
  /** What the tasks have in common, as a verb: "Uploading". The head then says "Uploading 12 of 40". */
  group?: string | undefined;
  action?: TaskTrayAction | undefined;
}

/** A task as it is now. */
export interface TaskTrayTask extends TaskTrayTaskInput {
  id: string;
  status: TaskTrayStatus;
  /** From 0 to 100, or `null` when nobody knows how far it is. */
  progress: number | null;
  /** Why it failed, for people to read. */
  error?: string | undefined;
  /** Stops it. Without it the row has no cross while the task runs. */
  onCancel?: (() => void) | undefined;
  /** Tries it again after it has failed. */
  onRetry?: (() => void) | undefined;
}

/** A task that a server reports. */
export type TaskTrayNewTask = TaskTrayTaskInput &
  Partial<Pick<TaskTrayTask, "id" | "status" | "progress" | "error" | "onCancel" | "onRetry">>;

export interface TaskTrayRunContext {
  /** Aborted when somebody cancels. Pass it to `fetch`. */
  signal: AbortSignal;
  /** Says how far it is, from 0 to 100. */
  onProgress: (progress: number | null) => void;
}

export interface TaskTrayRunOptions<T = unknown> {
  /** Whether people can stop it. Default `true`. */
  cancelable?: boolean | undefined;
  /** Whether people can try it again when it has failed. Default `true`. */
  retry?: boolean | undefined;
  /** Called with the result, also when the page that began it is gone. */
  onDone?: ((result: T) => void) | undefined;
  /** A button for the finished task, made from its result. */
  action?: ((result: T) => TaskTrayAction | undefined) | undefined;
}

export interface UseTaskTrayReturn {
  /**
   * All tasks, the oldest first. The list changes when a task comes, goes, or has another status or
   * text, but not with each step of its progress.
   */
  tasks: readonly TaskTrayTask[];
  /**
   * Adds a task, runs it when it is its turn, and follows it. The promise has the result, also when it
   * took a second try. It rejects when nobody can try again: at once with `retry: false`, or when the
   * row is taken away. Nobody has to catch it.
   */
  run: <T>(
    task: TaskTrayTaskInput,
    work: (context: TaskTrayRunContext) => Promise<T> | T,
    options?: TaskTrayRunOptions<T>,
  ) => Promise<T>;
  /** Adds a task that something else does, such as a server. Returns its id. */
  add: (task: TaskTrayNewTask) => string;
  /** Changes a task. One that isn't there any more is left alone. */
  update: (id: string, change: Partial<Omit<TaskTrayTask, "id">>) => void;
  /** Takes a task away. If `run` is still at it, it is stopped. */
  remove: (id: string) => void;
  /** Takes away all that are done or canceled. */
  clearDone: () => void;
}

/** What the head says. */
export interface TaskTraySum {
  /** The tasks at work or waiting. */
  active: number;
  done: number;
  failed: number;
  /** The tasks of this round: a new one begins when a task comes and nothing else is at work. */
  total: number;
  /** Those of this round that are over. */
  finished: number;
  /** How far the round is, from 0 to 100, or `null` for a single task whose length nobody knows. */
  progress: number | null;
  /** The word that all active tasks have in common. */
  group: string | undefined;
  /** The title, when there is only one task in this round. */
  title: string | undefined;
}

const isActive = ({ status }: TaskTrayTask) =>
  status === "waiting" || status === "running" || status === "paused";

const clean = (progress: number | null | undefined) =>
  progress == null || Number.isNaN(progress) ? null : Math.min(100, Math.max(0, progress));

function messageOf(error: unknown): string | undefined {
  const message = error instanceof Error ? error.message : error;
  return typeof message === "string" && message ? message : undefined;
}

const nothing: TaskTraySum = {
  active: 0,
  done: 0,
  failed: 0,
  total: 0,
  finished: 0,
  progress: 0,
  group: undefined,
  title: undefined,
};

interface Job {
  begin: () => void;
  stop: () => void;
}

/**
 * The tasks, outside React: work goes on while pages come and go, and a step of progress draws one
 * row. Every task is a new object when it changes, and the list a new one when it changes in more than
 * its progress.
 */
function createTasks(concurrency: number) {
  let limit = 1;
  let count = 0;
  let round = 0;
  const tasks = new Map<string, TaskTrayTask>();
  let list: readonly TaskTrayTask[] = [];
  let sum = nothing;
  const rounds = new Map<string, number>();
  const jobs = new Map<string, Job>();
  let queue: string[] = [];
  const atWork = new Set<string>();
  const listeners = new Set<() => void>();

  const addUp = (): TaskTraySum => {
    const all = [...tasks.values()];
    const active = all.filter(isActive);
    const mine = all.filter(({ id }) => rounds.get(id) === round);
    const share = mine.reduce(
      (total, task) => total + (isActive(task) ? (task.progress ?? 0) : 100),
      0,
    );
    const [first] = active;
    return {
      active: active.length,
      done: all.filter(({ status }) => status === "done").length,
      failed: all.filter(({ status }) => status === "failed").length,
      total: mine.length,
      finished: mine.length - mine.filter(isActive).length,
      progress:
        mine.length === 1 && first && first.progress === null
          ? null
          : mine.length > 0
            ? share / mine.length
            : 0,
      group: active.every(({ group }) => group === first?.group) ? first?.group : undefined,
      title: mine.length === 1 ? mine[0]?.title : undefined,
    };
  };

  const tell = (isStep = false) => {
    if (!isStep) list = [...tasks.values()];
    sum = addUp();
    for (const listener of listeners) listener();
  };
  const put = (id: string, change: Partial<TaskTrayTask>) => {
    const task = tasks.get(id);
    if (!task) return;
    const next = { ...task, ...change, id };
    if ("progress" in change) next.progress = clean(change.progress);
    // It had failed or was over, and is at work again.
    if (!isActive(task) && isActive(next)) join(id);
    tasks.set(id, next);
    tell(Object.keys(change).every((key) => key === "progress"));
  };
  /** A task belongs to the round that runs, or begins the next one. */
  const join = (id: string) => {
    if (![...tasks.values()].some(isActive)) round += 1;
    rounds.set(id, round);
  };

  const pump = () => {
    while (atWork.size < limit) {
      const next = queue.shift();
      if (next === undefined) return;
      jobs.get(next)?.begin();
    }
  };

  const setLimit = (next: number) => {
    limit = Math.max(1, Math.floor(next) || 1);
    pump();
  };
  setLimit(concurrency);

  const add = (input: TaskTrayNewTask): string => {
    count += 1;
    const id = input.id ?? `task-${count}`;
    // Told twice about the same one, such as by a server after a reload.
    const { status = "running" } = input;
    const task: TaskTrayTask = { ...input, id, status, progress: clean(input.progress) };
    if (isActive(task)) join(id);
    else rounds.set(id, round);
    tasks.set(id, task);
    tell();
    return id;
  };

  const drop = (ids: readonly string[]) => {
    const stopped: Job[] = [];
    for (const id of ids) {
      if (!tasks.delete(id)) continue;
      rounds.delete(id);
      queue = queue.filter((other) => other !== id);
      const job = jobs.get(id);
      jobs.delete(id);
      atWork.delete(id);
      if (job) stopped.push(job);
    }
    tell();
    for (const job of stopped) job.stop();
    pump();
  };

  const run: UseTaskTrayReturn["run"] = (input, work, options = {}) => {
    const { cancelable = true, retry = true, onDone, action } = options;
    let controller = new AbortController();
    let failure: unknown;
    let settle: { resolve: (result: never) => void; reject: (error: unknown) => void };
    const promise = new Promise<never>((resolve, reject) => {
      settle = { resolve, reject };
    });
    // Whoever only follows the tray needs no answer. Those who wait for one still get the error.
    promise.catch(() => {});

    const id = add({
      ...input,
      status: "waiting",
      onCancel: cancelable ? () => drop([id]) : undefined,
    });
    const begin = () => {
      atWork.add(id);
      controller = new AbortController();
      const { signal } = controller;
      // Also what a try that has failed still says, once there is another one.
      const isGone = () => signal.aborted || controller.signal !== signal || !tasks.has(id);
      put(id, { status: "running", progress: null, error: undefined, onRetry: undefined });
      const onProgress = (progress: number | null) => {
        if (!isGone() && atWork.has(id)) put(id, { progress });
      };
      // Not in the caller's own event, where an error at once would be thrown at them.
      Promise.resolve()
        // It may have been stopped since, as when all are at once.
        .then(() => (isGone() ? (undefined as never) : work({ signal, onProgress })))
        .then(
          (result) => {
            if (isGone()) return;
            jobs.delete(id);
            atWork.delete(id);
            put(id, {
              status: "done",
              progress: 100,
              onCancel: undefined,
              action: action?.(result) ?? input.action,
            });
            pump();
            settle.resolve(result as never);
            onDone?.(result);
          },
          (error) => {
            if (isGone()) return;
            failure = error;
            atWork.delete(id);
            if (!retry) {
              jobs.delete(id);
              settle.reject(error);
            }
            put(id, {
              status: "failed",
              error: messageOf(error),
              onRetry: retry ? again : undefined,
            });
            pump();
          },
        );
    };
    const again = () => {
      // Pressed twice, it runs once.
      if (tasks.get(id)?.status !== "failed") return;
      put(id, { status: "waiting", progress: null, error: undefined, onRetry: undefined });
      queue.unshift(id);
      pump();
    };
    jobs.set(id, {
      begin,
      stop: () => {
        const reason = failure ?? new DOMException("The task was canceled.", "AbortError");
        controller.abort(reason);
        settle.reject(reason);
      },
    });
    queue.push(id);
    pump();
    return promise;
  };

  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    list: () => list,
    sum: () => sum,
    task: (id: string) => tasks.get(id),
    /** Whether work of this page would be lost with it. */
    isAtWork: () => queue.length + atWork.size > 0,
    setLimit,
    drop,
    api: {
      run,
      add,
      update: put,
      remove: (id: string) => drop([id]),
      clearDone: () =>
        drop(
          list
            .filter(({ status }) => status === "done" || status === "canceled")
            .map(({ id }) => id),
        ),
    } satisfies Omit<UseTaskTrayReturn, "tasks">,
  };
}

type Tasks = ReturnType<typeof createTasks>;
const TasksContext = createContext<Tasks | null>(null);

function useTasks(who: string): Tasks {
  const tasks = useContext(TasksContext);
  if (!tasks) throw new Error(`Glowyx UI: ${who} needs a TaskTrayProvider around it.`);
  return tasks;
}

export interface TaskTrayProviderProps {
  /** How many tasks of `run` are at work at the same time. The others wait their turn. Default `3`. */
  concurrency?: number | undefined;
  /** Lets the browser ask before the tab is closed while `run` is at work. Default `true`. */
  warnOnLeave?: boolean | undefined;
  children?: ReactNode | undefined;
}

/** Holds the tasks. It stands in the app's root layout, above all that changes with the page. */
export function TaskTrayProvider({
  concurrency = 3,
  warnOnLeave = true,
  children,
}: TaskTrayProviderProps) {
  const [tasks] = useState(() => createTasks(concurrency));
  useEffect(() => tasks.setLimit(concurrency), [tasks, concurrency]);
  const isAtWork = useSyncExternalStore(tasks.subscribe, tasks.isAtWork, () => false);
  useLeaveGuard(warnOnLeave && isAtWork, { links: false });
  return <TasksContext.Provider value={tasks}>{children}</TasksContext.Provider>;
}

const none: readonly TaskTrayTask[] = [];

/** The tasks, and what adds and changes them. `run`, `add` and the others stay the same at every render. */
export function useTaskTray(): UseTaskTrayReturn {
  const store = useTasks("useTaskTray");
  const tasks = useSyncExternalStore(store.subscribe, store.list, () => none);
  return useMemo(() => ({ tasks, ...store.api }), [tasks, store]);
}

export interface TaskTrayLabels {
  /** The head while something is at work. Default: `"Uploading 12 of 40"`, or the title of a single task. */
  working: (sum: TaskTraySum) => string;
  /** The head when nothing is. Default: `"All 40 done"`, `"2 failed, 38 done"`, `"report.pdf done"`. */
  finished: (sum: TaskTraySum) => string;
  /** Said when tasks have been added. Default: `"40 tasks started"`, or `"report.pdf started"` for one. */
  started: (count: number, title: string) => string;
  /** Said when one has failed. Default `"report.pdf failed: The connection was lost"`. */
  failed: (title: string, error: string | undefined) => string;
  /** The row that stands for many finished tasks. Default `"38 done"`. */
  doneGroup: (count: number) => string;
  /** The second line of a row that has nothing else to say. */
  status: Readonly<Record<TaskTrayStatus, string>>;
  /** Default `"Cancel report.pdf"`. */
  cancel: (title: string) => string;
  /** Default `"Remove report.pdf"`. */
  remove: (title: string) => string;
  /** Default `"Try again"`. The title is added for screen readers. */
  retry: string;
  /** The cross in the head. Default `"Close"`. */
  close: string;
  /** Asked when it is closed while something runs. Default `"Stop 3 tasks?"`. */
  stopTitle: (count: number) => string;
  /** Default `"What isn't finished will be lost."`. */
  stopDescription: string;
  /** Default `"Stop"`. */
  stop: string;
  /** Default `"Keep going"`. */
  keep: string;
}

const defaultLabels: TaskTrayLabels = {
  working: ({ group, title, total, finished }) =>
    total === 1 && title
      ? title
      : `${group ?? "Working on"} ${Math.min(total, finished + 1)} of ${total}`,
  finished: ({ done, failed, title }) => {
    if (failed > 0) return done > 0 ? `${failed} failed, ${done} done` : `${failed} failed`;
    if (done === 0) return "Canceled";
    if (done === 1) return title ? `${title} done` : "1 done";
    return `All ${done} done`;
  },
  started: (count, title) => (count === 1 ? `${title} started` : `${count} tasks started`),
  failed: (title, error) => (error ? `${title} failed: ${error}` : `${title} failed`),
  doneGroup: (count) => `${count} done`,
  status: {
    waiting: "Waiting",
    running: "Running",
    paused: "Paused",
    done: "Done",
    failed: "Failed",
    canceled: "Canceled",
  },
  cancel: (title) => `Cancel ${title}`,
  remove: (title) => `Remove ${title}`,
  retry: "Try again",
  close: "Close",
  stopTitle: (count) => (count === 1 ? "Stop this task?" : `Stop ${count} tasks?`),
  stopDescription: "What isn't finished will be lost.",
  stop: "Stop",
  keep: "Keep going",
};

type Size = "sm" | "md";

export interface TaskTrayItemOwnProps {
  /** The task to draw. */
  task: TaskTrayTask;
  /** 40 or 48px high. The small one has its second line only when it has failed. Default `"md"`. */
  size?: Size | undefined;
  /** Takes the row away. Without it a finished task has no cross. */
  onRemove?: (() => void) | undefined;
  /** The words of the row. */
  labels?: Partial<TaskTrayLabels> | undefined;
}

export type TaskTrayItemProps = TaskTrayItemOwnProps & Omit<PartProps<"li">, "children">;

const iconStates = {
  waiting: "idle",
  running: "pending",
  done: "success",
  failed: "error",
  canceled: "cancelled",
} as const;

/**
 * One task as a row: its icon, its title and what to say about it, a ring that turns into a tick, and a
 * cross. The tray draws its own; use it alone for a list of tasks on a page, in a `ul`.
 */
export const TaskTrayItem = forwardRef<HTMLElement, TaskTrayItemProps>(function TaskTrayItem(
  { task, size = "md", onRemove, labels, ...props },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const { title, detail, icon, status, progress, error, action, onCancel, onRetry } = task;
  const active = isActive(task);
  const failed = status === "failed";
  const percent = status === "running" && progress !== null ? `${Math.floor(progress)}%` : null;
  const said = failed ? (error ?? words.status.failed) : detail;
  const cross = active ? onCancel : onRemove;

  return usePart(
    "li",
    "task-tray-item",
    cn(
      "@container relative flex min-w-0 list-none items-center gap-3 ps-4 pe-2 text-sm",
      size === "sm" ? "min-h-10 py-1" : "min-h-12 py-1.5",
    ),
    {
      ...props,
      children: (
        <>
          {icon && (
            <span
              data-slot="task-tray-item-icon"
              aria-hidden="true"
              className="@max-[13rem]:hidden flex shrink-0 text-muted-foreground [&>svg:not([class*='size-'])]:size-4"
            >
              {icon}
            </span>
          )}
          {/* The button goes under the words where both have too little room, as with large text. */}
          <span
            data-slot="task-tray-item-main"
            className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1"
          >
            <span
              data-slot="task-tray-item-text"
              className="flex min-w-[min(7rem,100%)] flex-1 flex-col"
            >
              <Truncate at="middle" keepEnd="extension" focusable={false} className="font-medium">
                {title}
              </Truncate>
              {(size === "md" || failed) && (
                <span
                  data-slot="task-tray-item-detail"
                  className={cn(
                    "flex min-w-0 gap-1.5 text-xs",
                    failed ? "text-destructive" : "text-muted-foreground",
                  )}
                >
                  <span
                    data-slot="task-tray-item-said"
                    dir="auto"
                    className={failed ? "min-w-0 wrap-anywhere" : "min-w-0 truncate"}
                  >
                    {status === "running" && percent && !detail
                      ? percent
                      : (said ?? words.status[status])}
                  </span>
                  {percent && detail && (
                    <span data-slot="task-tray-item-percent" className="shrink-0 tabular-nums">
                      {percent}
                    </span>
                  )}
                </span>
              )}
            </span>
            {failed && onRetry && (
              <Button variant="outline" size="sm" onClick={onRetry} className="h-7 px-2.5 text-xs">
                {words.retry}{" "}
                <span data-slot="task-tray-item-subject" className="sr-only">
                  {title}
                </span>
              </Button>
            )}
            {status === "done" && action && (
              <Button
                variant="link"
                size="sm"
                onClick={action.onClick}
                className="h-7 px-1.5 text-xs"
              >
                {action.label}{" "}
                <span data-slot="task-tray-item-subject" className="sr-only">
                  {title}
                </span>
              </Button>
            )}
          </span>
          {active && (
            <span
              data-slot="task-tray-item-progress"
              role="progressbar"
              aria-label={title}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress === null ? undefined : Math.floor(progress)}
              aria-valuetext={status === "running" ? undefined : words.status[status]}
              className="sr-only"
            />
          )}
          {status === "paused" ? (
            <CirclePauseIcon
              data-slot="task-tray-item-paused"
              aria-hidden="true"
              className="size-5 shrink-0 text-muted-foreground"
            />
          ) : (
            <TaskStatusIcon
              state={iconStates[status]}
              idle="dashed"
              value={progress === null ? undefined : progress / 100}
              size={20}
              // The ring is all a small row says, and in the others the words are cut first.
              label={active || (size === "md" && !detail) ? undefined : words.status[status]}
              className="shrink-0"
            />
          )}
          {/* One button for both, so that the focus stays when a task is done while somebody is on it. */}
          {cross ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={(active ? words.cancel : words.remove)(title)}
              onClick={cross}
              className="-ms-1 size-7 text-muted-foreground hover:text-foreground"
            >
              <XIcon aria-hidden="true" />
            </Button>
          ) : (
            <span data-slot="task-tray-item-space" className="-ms-1 w-7 shrink-0" />
          )}
        </>
      ),
    },
    ref,
    { "data-status": status, "data-size": size },
  );
});

/** Draws again for this task's progress, and no other's. */
const TaskRow = memo(function TaskRow({
  id,
  size,
  labels,
}: {
  id: string;
  size: Size;
  labels: Partial<TaskTrayLabels> | undefined;
}) {
  const store = useTasks("TaskTray");
  const read = () => store.task(id);
  const task = useSyncExternalStore(store.subscribe, read, read);
  if (!task) return null;
  return (
    <TaskTrayItem
      task={task}
      size={size}
      labels={labels}
      onRemove={() => store.api.remove(id)}
      data-task={id}
      // Two hundred rows cost no more than those in sight.
      className={cn(
        "[content-visibility:auto]",
        size === "sm"
          ? "[contain-intrinsic-size:auto_2.5rem]"
          : "[contain-intrinsic-size:auto_3rem]",
      )}
    />
  );
});

/** The row that had the focus last, and where it was. */
interface Place {
  id: string | undefined;
  index: number;
}

interface TrayValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  close: () => void;
  words: TaskTrayLabels;
  listId: string;
  toggle: { current: HTMLElement | null };
}
const TrayContext = createContext<TrayValue | null>(null);

export type TaskTrayHeaderProps = PartProps<"div">;

/**
 * The head of the tray: what all tasks come to, a button that folds the list, a cross, and one bar for
 * all. The tray draws it by itself. Give TaskTray one with `children` as its `header` to write other
 * words, or to put a button beside them.
 */
export const TaskTrayHeader = forwardRef<HTMLElement, TaskTrayHeaderProps>(function TaskTrayHeader(
  { children, ...props },
  ref,
) {
  const store = useTasks("TaskTrayHeader");
  const tray = useContext(TrayContext);
  if (!tray) throw new Error("Glowyx UI: TaskTrayHeader belongs into a TaskTray.");
  const { open, setOpen, close, words, listId, toggle } = tray;
  const sum = useSyncExternalStore(store.subscribe, store.sum, () => nothing);
  const text = sum.active > 0 ? words.working(sum) : words.finished(sum);

  return usePart(
    "div",
    "task-tray-header",
    "relative flex min-h-11 shrink-0 items-center gap-1 pe-2",
    {
      ...props,
      children: (
        <>
          <button
            ref={toggle as RefObject<HTMLButtonElement>}
            type="button"
            data-slot="task-tray-toggle"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            onClick={() => setOpen(!open)}
            className="flex min-h-11 min-w-0 flex-1 cursor-(--glowyx-cursor-action,pointer) items-center gap-2 rounded-lg ps-4 pe-2 text-start font-medium text-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset"
          >
            {!open && sum.active === 0 && (
              <TaskStatusIcon
                state={sum.failed > 0 ? "error" : "success"}
                size={18}
                className="shrink-0"
              />
            )}
            <span data-slot="task-tray-sum" className="min-w-0 flex-1 truncate tabular-nums">
              {text}
            </span>
            <ChevronDownIcon
              data-slot="task-tray-chevron"
              aria-hidden="true"
              className={cn(
                "size-4 shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none",
                !open && "rotate-180",
              )}
            />
          </button>
          {children}
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={words.close}
            onClick={close}
            className="size-7 text-muted-foreground hover:text-foreground"
          >
            <XIcon aria-hidden="true" />
          </Button>
          {sum.active > 0 && (
            <Progress
              value={sum.progress}
              aria-label={text}
              className="absolute inset-x-0 bottom-0 gap-0 [&_[data-slot=progress-track]]:h-0.5 [&_[data-slot=progress-track]]:rounded-none forced-colors:[&_[data-slot=progress-track]]:border-0"
            />
          )}
        </>
      ),
    },
    ref,
  );
});

/** Failed ones first, since they wait for somebody. What is over goes to the end, the newest first. */
const places: Record<TaskTrayStatus, number> = {
  failed: 0,
  running: 1,
  paused: 1,
  waiting: 2,
  done: 3,
  canceled: 3,
};
/** More finished tasks than this fold into one row. */
const MANY = 10;

function TaskList({
  id,
  label,
  size,
  labels,
  words,
  toggle,
  place,
}: {
  id: string;
  label: string;
  size: Size;
  labels: Partial<TaskTrayLabels> | undefined;
  words: TaskTrayLabels;
  toggle: { current: HTMLElement | null };
  place: { current: Place };
}) {
  const { tasks } = useTaskTray();
  const [showsDone, setShowsDone] = useState(false);
  const { ref, bodyProps } = useOverlayBody<HTMLDivElement>();
  // The sort keeps the order of equals.
  const sorted = [...tasks].sort((a, b) => places[a.status] - places[b.status]);
  const live = sorted.filter(({ status }) => places[status] < 3);
  const over = sorted.filter(({ status }) => places[status] === 3).reverse();
  const folds = over.length > MANY;
  const shown = folds && !showsDone ? live : [...live, ...over];

  // A row that goes hands the focus to the next one, and a button that goes to another one in its row.
  const part = shown.map((task) => `${task.id} ${task.status}`).join("\n");
  useFocusHandover(ref, part, () => {
    const rows = [...(ref.current?.querySelectorAll<HTMLElement>("[data-task]") ?? [])];
    const { id, index } = place.current;
    const same = rows.find((row) => row.dataset.task === id);
    const order = [same, ...rows.slice(index), ...rows.slice(0, index).reverse()];
    for (const row of order) {
      const buttons = row ? tabbableIn(row) : [];
      if (buttons.length > 0) return buttons[buttons.length - 1];
    }
    return toggle.current;
  });

  const row = ({ id }: TaskTrayTask) => <TaskRow key={id} id={id} size={size} labels={labels} />;
  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: it has the role `region` whenever it is a Tab stop
    <div
      ref={ref as RefObject<HTMLDivElement>}
      {...bodyProps}
      aria-label={bodyProps.role ? label : undefined}
      id={id}
      data-slot="task-tray-body"
      className="max-h-[min(var(--glowyx-task-tray-list-height,20rem),50dvh)] overflow-y-auto overscroll-contain border-border border-t py-1 focus-visible:outline-hidden focus-visible:inset-ring-(length:--glowyx-ring-width,3px) focus-visible:inset-ring-ring"
    >
      <ul data-slot="task-tray-list" className="m-0 flex list-none flex-col p-0">
        {live.map(row)}
        {folds && (
          <li data-slot="task-tray-done" className="flex">
            <button
              type="button"
              data-slot="task-tray-done-toggle"
              aria-expanded={showsDone}
              onClick={() => setShowsDone(!showsDone)}
              className="flex min-h-10 flex-1 cursor-(--glowyx-cursor-action,pointer) items-center gap-2 ps-4 pe-4 text-start text-muted-foreground text-sm hover:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset"
            >
              <span data-slot="task-tray-done-text" className="flex-1">
                {words.doneGroup(over.length)}
              </span>
              <ChevronDownIcon
                data-slot="task-tray-chevron"
                aria-hidden="true"
                className={cn("size-4 shrink-0", showsDone && "rotate-180")}
              />
            </button>
          </li>
        )}
        {(!folds || showsDone) && over.map(row)}
      </ul>
    </div>
  );
}

export interface TaskTrayOwnProps {
  /** The name of the region. Default `"Tasks"`. */
  label?: string | undefined;
  /**
   * The corner of the window it stands in, in the reading direction, or `"static"` to stand where you put
   * it. Default `"bottom-end"`.
   */
  position?: "bottom-end" | "bottom-start" | "static" | undefined;
  /** Whether the list shows, and not only the head. Use with `onOpenChange` to control it. */
  open?: boolean | undefined;
  /** Whether it shows when the first task comes. Default: `true`, but `false` on a phone. */
  defaultOpen?: boolean | undefined;
  /** Called when somebody folds it, and when it folds by itself after all is done. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Rows of 40 or 48px. Default `"md"`. */
  size?: Size | undefined;
  /** The head. Default: a TaskTrayHeader. */
  header?: ReactNode | undefined;
  /** The words. */
  labels?: Partial<TaskTrayLabels> | undefined;
}

export type TaskTrayProps = TaskTrayOwnProps &
  Omit<PartProps<"section">, keyof TaskTrayOwnProps | "children">;

const positions = {
  "bottom-end": "fixed end-4 z-40 mb-4",
  "bottom-start": "fixed start-4 z-40 mb-4",
  static: "relative",
};

/** So long after the last task is done the list folds, in milliseconds. */
const REST = 5000;
/** What happens within this time is said in one sentence, in milliseconds. */
const TOGETHER = 400;

/**
 * Shows the tasks of the TaskTrayProvider in a corner of the window. It comes with the first task, folds
 * once all is done, and stays while something has failed.
 */
export const TaskTray = forwardRef<HTMLElement, TaskTrayProps>(function TaskTray(
  {
    label = "Tasks",
    position = "bottom-end",
    open: openProp,
    defaultOpen,
    onOpenChange,
    size = "md",
    header = <TaskTrayHeader />,
    labels,
    onFocus,
    ...props
  },
  forwardedRef,
) {
  const store = useTasks("TaskTray");
  const { tasks } = useTaskTray();
  const words = { ...defaultLabels, ...labels };
  const isPhone = useMediaQuery("(max-width: 39.99rem)");
  /** `null` until somebody folds or opens it: then the width of the window decides. */
  const [wanted, setWanted] = useState<boolean | null>(defaultOpen ?? null);
  const open = openProp ?? wanted ?? !isPhone;
  const setOpen = (next: boolean) => {
    setWanted(next);
    onOpenChange?.(next);
  };
  const listId = useId();
  const root = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLElement | null>(null);
  const place = useRef<Place>({ id: undefined, index: 0 });
  const ref = useMergedRefs(root, forwardedRef);

  const active = tasks.filter(isActive).length;
  const failed = tasks.filter(({ status }) => status === "failed").length;

  // All is done: it says so for a moment, and then takes less room.
  const rests = tasks.length > 0 && active === 0 && failed === 0;
  const fold = useStableCallback(() => setOpen(false));
  useEffect(() => {
    if (!rests || !open) return;
    let timer: ReturnType<typeof setTimeout>;
    const look = () => {
      const tray = root.current;
      const { activeElement } = (tray?.getRootNode() ?? document) as Document | ShadowRoot;
      // Somebody is reading it.
      if (tray?.matches(":hover") || tray?.contains(activeElement)) timer = setTimeout(look, 1000);
      else fold();
    };
    timer = setTimeout(look, REST);
    return () => clearTimeout(timer);
  }, [rests, open, fold]);

  const { announce, region } = useAnnounce({ delay: 0 });
  const heard = useRef<ReadonlyMap<string, TaskTrayStatus>>(new Map());
  const news = useRef({ started: [] as string[], failed: [] as TaskTrayTask[] });
  const say = useStableCallback(() => {
    const { started, failed } = news.current;
    news.current = { started: [], failed: [] };
    const sum = store.sum();
    const sentences: string[] = [];
    if (sum.active > 0 && started[0] !== undefined) {
      sentences.push(words.started(started.length, started[0]));
    }
    for (const { title, error } of failed.slice(0, 3)) sentences.push(words.failed(title, error));
    if (sum.active === 0 && sum.done + sum.failed > 0 && (failed.length === 0 || sum.total > 1)) {
      sentences.push(words.finished(sum));
    }
    if (sentences.length > 0) announce(sentences.join(". "));
  });
  const waiting = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    const before = heard.current;
    heard.current = new Map(tasks.map(({ id, status }) => [id, status]));
    let isNews = false;
    for (const task of tasks) {
      const last = before.get(task.id);
      if (last === undefined && isActive(task)) news.current.started.push(task.title);
      else if (last !== task.status && task.status === "failed") news.current.failed.push(task);
      else if (last === undefined || last === task.status || task.status !== "done") continue;
      isNews = true;
    }
    if (!isNews) return;
    waiting.current ??= setTimeout(() => {
      waiting.current = undefined;
      say();
    }, TOGETHER);
  }, [tasks, say]);
  useEffect(
    () => () => {
      clearTimeout(waiting.current);
      waiting.current = undefined;
    },
    [],
  );

  const [asks, setAsks] = useState(false);
  /** What had the focus before the tray, for when the tray goes away with it. */
  const before = useRef<HTMLElement | null>(null);
  const stoppable = tasks.filter((task) => isActive(task) && task.onCancel);
  /** What the question said last: it stays while the window fades out. */
  const [count, setCount] = useState(0);
  if (asks && stoppable.length === 0) setAsks(false);
  else if (asks && count !== stoppable.length) setCount(stoppable.length);
  const clear = () => {
    const isLast = active === stoppable.length;
    // A server hears of it by its own handler.
    for (const task of stoppable) task.onCancel?.();
    const kept = new Set(tasks.filter((task) => isActive(task) && !task.onCancel));
    store.drop(tasks.flatMap((task) => (kept.has(task) ? [] : [task.id])));
    if (!isLast) setOpen(false);
  };
  const isThere = tasks.length > 0;
  const [wasThere, setWasThere] = useState(isThere);
  if (wasThere !== isThere) {
    setWasThere(isThere);
    // The next task finds it as the first one did.
    if (!isThere) setWanted(defaultOpen ?? null);
  }
  useEffect(() => {
    if (isThere) return;
    const { activeElement, body } = document;
    if (!activeElement || activeElement === body) before.current?.focus();
  }, [isThere]);

  const value: TrayValue = {
    open,
    setOpen,
    close: () => (stoppable.length > 0 ? setAsks(true) : clear()),
    words,
    listId,
    toggle,
  };
  const { style, ...rest } = props;
  const tray = usePart(
    "section",
    "task-tray",
    cn(
      "flex w-(--glowyx-task-tray-width,--spacing(88)) max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-(--glowyx-task-tray-radius,var(--glowyx-radius-popup,--theme(--radius-lg))) border-(length:--glowyx-line,1px) border-border bg-popover text-popover-foreground",
      position === "static" ? "max-w-full" : popupClasses.shadow,
      positions[position],
    ),
    {
      ...rest,
      style: position === "static" ? style : { ...edgeInsetStyle("bottom"), ...style },
      onFocus: (event: FocusEvent<HTMLElement>) => {
        onFocus?.(event);
        const from = event.relatedTarget;
        if (from instanceof HTMLElement && !event.currentTarget.contains(from)) {
          before.current = from;
        }
        const row = event.target.closest<HTMLElement>("[data-task]");
        if (row) {
          const rows = event.currentTarget.querySelectorAll("[data-task]");
          place.current = { id: row.dataset.task, index: [...rows].indexOf(row) };
        }
      },
      children: (
        <>
          {header}
          {open && (
            <TaskList
              id={listId}
              label={label}
              size={size}
              labels={labels}
              words={words}
              toggle={toggle}
              place={place}
            />
          )}
        </>
      ),
    },
    ref,
    { "aria-label": label, "data-open": open ? "" : undefined, "data-position": position },
  );

  return (
    <TrayContext.Provider value={value}>
      {/* Always there, since a region that comes with its text isn't read. */}
      <span data-slot="task-tray-announcer" className="fixed">
        {region}
      </span>
      {isThere && tray}
      <ConfirmDialog
        open={asks}
        onOpenChange={setAsks}
        title={words.stopTitle(count)}
        description={words.stopDescription}
        action={words.stop}
        cancel={words.keep}
        variant="destructive"
        onConfirm={clear}
        // The cross that asked is gone with the tray.
        finalFocus={() => (root.current ? true : (before.current ?? false))}
      />
    </TrayContext.Provider>
  );
});
