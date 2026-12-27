"use client";

import { Collapsible as BaseCollapsible } from "@base-ui/react/collapsible";
import { cn } from "cn";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  GripVerticalIcon,
  PlusIcon,
  XIcon,
} from "lucide-react";
import {
  createContext,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { moveItem, useDragOrder } from "../../hooks/use-drag-order.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  type AgentPlanTask,
  type AgentPlanTaskStatus,
  countTasks,
  mergePlan,
  planWindow,
  presentTask,
  type ShownTask,
} from "../../lib/agent-plan-tasks.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { runStatusLabels } from "../../lib/run-status.js";
import { TaskStatusIcon, type TaskStatusIconProps } from "../icons/task-status-icon.js";
import { Button } from "./button.js";
import {
  CollapsibleContent,
  type CollapsibleContentProps,
  CollapsibleTrigger,
} from "./collapsible.js";
import { Progress } from "./progress.js";
import { ScrollBox } from "./scroll-box.js";
import { Textarea } from "./textarea.js";

/** All words that an Agent Plan writes. */
export interface AgentPlanLabels {
  /** How far it is: "3 of 7". */
  count: (done: number, total: number) => string;
  /** The same for a draft: "7 tasks". */
  tasks: (total: number) => string;
  /** The state of a task, in a word. */
  status: (status: AgentPlanTaskStatus) => string;
  /** Marks a task that was finished and has begun anew. */
  again: string;
  allDone: (total: number) => string;
  /** What a screen reader hears when tasks are done, and when the agent leaves some out. */
  finished: (titles: readonly string[]) => string;
  skipped: (titles: readonly string[]) => string;
  showEarlier: (count: number) => string;
  hideEarlier: string;
  showLater: (count: number) => string;
  hideLater: string;
  start: string;
  /** When `onApprove` failed. */
  failed: (error: unknown) => string;
  add: string;
  /** What a task without a title is called. */
  unnamed: string;
  /** Names the field of a task, by its place. */
  title: (position: number) => string;
  moveUp: (title: string) => string;
  moveDown: (title: string) => string;
  remove: (title: string) => string;
  moved: (title: string, position: number, count: number) => string;
  removed: (title: string) => string;
}

const english: AgentPlanLabels = {
  count: (done, total) => `${done} of ${total}`,
  tasks: (total) => (total === 1 ? "1 task" : `${total} tasks`),
  status: (status) => (status === "skipped" ? "Skipped" : runStatusLabels[status]),
  again: "Again",
  allDone: (total) => (total === 1 ? "The task is done" : `All ${total} tasks are done`),
  finished: (titles) => `Done: ${titles.join(", ")}`,
  skipped: (titles) => `Skipped: ${titles.join(", ")}`,
  showEarlier: (count) => `Show ${count} earlier`,
  hideEarlier: "Hide earlier",
  showLater: (count) => `Show ${count} more`,
  hideLater: "Show fewer",
  start: "Start",
  failed: (error) =>
    (error instanceof Error && error.message) || "The plan couldn’t be started. Try again.",
  add: "Add a task",
  unnamed: "New task",
  title: (position) => `Task ${position}`,
  moveUp: (title) => `Move ${title} up`,
  moveDown: (title) => `Move ${title} down`,
  remove: (title) => `Remove ${title}`,
  moved: (title, position, count) => `${title}, moved to ${position} of ${count}`,
  removed: (title) => `Removed: ${title}`,
};

/** How long a bar says that all is done before it goes, in milliseconds. */
const FAREWELL = 5000;

export type AgentPlanStatus = "draft" | "running" | "done";

export interface AgentPlanOwnProps {
  /**
   * The tasks. Give each the same `id` whenever the plan is rewritten: one that is missing from a
   * running plan then stays, crossed out as skipped.
   */
  items?: readonly AgentPlanTask[] | undefined;
  /** The tasks at the start, when the component keeps them. */
  defaultItems?: readonly AgentPlanTask[] | undefined;
  /** Runs when somebody changes a title, or adds, moves or removes a task. */
  onItemsChange?: ((items: readonly AgentPlanTask[]) => void) | undefined;
  /** Where the plan is. Default: `"done"` once every task is, else `"running"`. */
  status?: AgentPlanStatus | undefined;
  /** Lets people change what hasn't begun. Default `false`. */
  editable?: boolean | undefined;
  /**
   * Shows a Start button on a draft, and gets the tasks that have a title. A promise keeps the button
   * busy; if it rejects, the reason shows and the plan can be started again.
   */
  onApprove?: ((items: readonly AgentPlanTask[]) => unknown) | undefined;
  /** A card, or one line over the prompt that opens upwards. Default `"card"`. */
  variant?: "card" | "bar" | undefined;
  /** Whether the tasks show. */
  open?: boolean | undefined;
  /** Whether they do at the start. Default `true` for a card, `false` for a bar. */
  defaultOpen?: boolean | undefined;
  onOpenChange?: BaseCollapsible.Root.Props["onOpenChange"] | undefined;
  /** The name of the plan, which its header shows. Default `"Plan"`. */
  label?: string | undefined;
  /** A longer plan shows so many tasks round the present one. A draft shows all. Default `7`. */
  limit?: number | undefined;
  /** The words, for another language. */
  labels?: Partial<AgentPlanLabels> | undefined;
}

export type AgentPlanProps = Omit<BaseCollapsible.Root.Props, keyof AgentPlanOwnProps> &
  AgentPlanOwnProps;

interface Plan {
  id: string;
  label: string;
  labels: AgentPlanLabels;
  variant: "card" | "bar";
  status: AgentPlanStatus;
  open: boolean;
  limit: number;
  shown: readonly ShownTask[];
  items: readonly AgentPlanTask[];
  setItems: (items: readonly AgentPlanTask[]) => void;
  /** Takes one out for good, so that it doesn't come back as skipped. */
  remove: (id: string) => void;
  canEdit: boolean;
  start: (() => void) | undefined;
  starting: boolean;
  error: unknown;
}

const PlanContext = createContext<Plan | null>(null);

function usePlan(part: string): Plan {
  const plan = useContext(PlanContext);
  if (!plan) throw new Error(`Glowyx UI: ${part} must be inside an AgentPlan.`);
  return plan;
}

const rootClasses = {
  card: "rounded-(--glowyx-agent-plan-radius,--theme(--radius-lg)) border border-border bg-card shadow-foreground/6 shadow-xs",
  bar: [
    // The prompt below it closes the shape.
    "rounded-t-(--glowyx-agent-plan-radius,--theme(--radius-lg)) border border-border border-b-0 bg-muted",
    "transition-[height,opacity,visibility] duration-150 [interpolate-size:allow-keywords] motion-reduce:transition-none",
    "data-gone:invisible data-gone:h-0 data-gone:overflow-hidden data-gone:border-0 data-gone:opacity-0",
  ].join(" "),
};

/**
 * The tasks an agent means to do, and how far it is. Without children it draws a header, the tasks and,
 * for a draft, the buttons.
 */
export const AgentPlan = forwardRef<HTMLDivElement, AgentPlanProps>(function AgentPlan(
  {
    items: itemsProp,
    defaultItems = [],
    onItemsChange,
    status: statusProp,
    editable = false,
    onApprove,
    variant = "card",
    open: openProp,
    defaultOpen = variant === "card",
    onOpenChange,
    label = "Plan",
    limit = 7,
    labels: ownLabels,
    className,
    children,
    ...props
  },
  forwardedRef,
) {
  const labels = { ...english, ...ownLabels };
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const { announce, region } = useAnnounce();
  const [items, setItems] = useControllableState({
    value: itemsProp,
    defaultValue: defaultItems,
    onValueChange: onItemsChange,
    name: "items",
  });
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;

  // What is drawn: the plan as it is, and what a running one has lost on the way.
  const isDraft = statusProp === "draft";
  const [removed, setRemoved] = useState<ReadonlySet<string>>(new Set());
  const [memory, setMemory] = useState({ items, isDraft, shown: items as readonly ShownTask[] });
  let { shown } = memory;
  if (memory.items !== items || memory.isDraft !== isDraft) {
    // Until it starts, a plan has no history.
    shown = isDraft || memory.isDraft ? items : mergePlan(shown, items, removed);
    setMemory({ items, isDraft, shown });
  }
  const { done, total } = countTasks(shown);
  const isAllDone = total > 0 && done === total;
  const status = statusProp ?? (isAllDone ? "done" : "running");

  // Empty, so that `labels.failed` takes its own words when there is no reason.
  const approval = useAsyncAction((_, tasks: readonly AgentPlanTask[]) => onApprove?.(tasks), {
    failedMessage: "",
  });
  const start = () => {
    const named = items.map((task) => ({ ...task, title: task.title.trim() }));
    approval.run(named.filter(({ title }) => title));
  };

  // ---- What is said: each task that is done, once, and each that is left out.
  const known = useRef(shown);
  const tell = useStableCallback(() => {
    const before = new Map(known.current.map((task) => [task.id, task.status]));
    known.current = shown;
    if (isDraft) return;
    const now = (status: AgentPlanTaskStatus) =>
      shown
        .filter((task) => task.status === status && (before.get(task.id) ?? status) !== status)
        .map(({ title }) => title);
    const finished = now("done");
    const skipped = now("skipped");
    const message = [
      finished.length > 0 && (isAllDone ? labels.allDone(total) : labels.finished(finished)),
      skipped.length > 0 && labels.skipped(skipped),
    ].filter(Boolean);
    if (message.length > 0) announce(message.join(". "));
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: for each other plan
  useEffect(tell, [shown, tell]);

  // ---- A bar that has seen the end goes. One that somebody reads or points at waits.
  const isDone = status === "done";
  const wasRunning = useRef(false);
  const [isGone, setGone] = useState(false);
  useEffect(() => {
    if (!isDone) {
      wasRunning.current = true;
      setGone(false);
      return;
    }
    if (variant !== "bar" || open || !wasRunning.current) return;
    let timer = setTimeout(function leave() {
      if (root.current?.matches(":hover,:focus-within")) timer = setTimeout(leave, 1000);
      else setGone(true);
    }, FAREWELL);
    return () => clearTimeout(timer);
  }, [isDone, variant, open]);

  const plan: Plan = {
    ...{ id, label, labels, variant, status, open, limit, shown, items, setItems },
    remove(task) {
      const title = items.find((it) => it.id === task)?.title || labels.unnamed;
      setRemoved((ids) => new Set(ids).add(task));
      setItems(items.filter((it) => it.id !== task));
      announce(labels.removed(title));
    },
    canEdit: editable && !isDone && !approval.pending,
    start: isDraft && onApprove ? start : undefined,
    starting: approval.pending,
    error: approval.error,
  };

  return (
    <PlanContext.Provider value={plan}>
      <BaseCollapsible.Root
        ref={ref}
        data-slot="agent-plan"
        data-variant={variant}
        data-status={status}
        data-gone={isGone ? "" : undefined}
        role="group"
        aria-label={label}
        open={open}
        onOpenChange={(next, details) => {
          onOpenChange?.(next, details);
          if (!details.isCanceled) setOwnOpen(next);
        }}
        className={mergeClassName(
          [
            "relative flex w-full min-w-0 flex-col text-card-foreground text-sm",
            rootClasses[variant],
          ],
          className,
        )}
        {...props}
      >
        {children ?? (
          <>
            <AgentPlanHeader />
            <AgentPlanList />
            <AgentPlanActions />
          </>
        )}
        {/* It still says what it has to when the bar has gone. */}
        <span data-slot="agent-plan-status" className="visible absolute">
          {region}
        </span>
      </BaseCollapsible.Root>
    </PlanContext.Provider>
  );
});

const marks: Record<AgentPlanTaskStatus, TaskStatusIconProps> = {
  pending: { state: "idle" },
  running: { state: "pending" },
  waiting: { state: "warning", look: "solid" },
  done: { state: "success", look: "solid" },
  error: { state: "error", look: "solid" },
  stopped: { state: "cancelled", look: "solid" },
  skipped: { state: "cancelled" },
};
const Mark = ({ status, className }: { status: AgentPlanTaskStatus; className?: string }) => (
  <TaskStatusIcon {...marks[status]} className={cn("size-4.5 shrink-0", className)} />
);

export type AgentPlanHeaderProps = PartProps<"div">;

/**
 * The name of the plan and how much of it is done; a press folds the tasks. A bar shows the present task
 * instead while it is folded. Children take the place of the name.
 */
export const AgentPlanHeader = forwardRef<HTMLElement, AgentPlanHeaderProps>(
  function AgentPlanHeader({ children, ...props }, ref) {
    const { id, label, labels, variant, status, shown, open } = usePlan("AgentPlanHeader");
    const { done, total } = countTasks(shown);
    const isBar = variant === "bar";
    const isDraft = status === "draft";
    const present = shown[presentTask(shown)];
    const isAllDone = total > 0 && done === total;
    const count = isDraft ? labels.tasks(total) : labels.count(done, total);

    let title = children ?? label;
    // Opened, the list says what is being done.
    const showsPresent = isBar && !isDraft && !open;
    if (showsPresent) {
      if (isAllDone) title = labels.allDone(total);
      else if (status === "running" && present) title = present.title;
    }

    return usePart(
      "div",
      "agent-plan-header",
      // It opens upwards, and is still first to be read.
      cn("min-w-0", isBar && "order-last"),
      {
        ...props,
        children: (
          <>
            <CollapsibleTrigger
              className={cn(
                "flex w-full items-center rounded-[calc(var(--glowyx-agent-plan-radius,var(--radius))-1px)] text-start",
                "[:where(&)]:hover:bg-foreground/4",
                isBar ? "min-h-10 gap-2.5 px-3 py-1.5" : "gap-3 px-4 py-3",
              )}
            >
              {showsPresent && (
                <Mark status={isAllDone ? "done" : (present?.status ?? "stopped")} />
              )}
              <span
                id={`${id}title`}
                data-slot="agent-plan-title"
                className={cn(
                  "min-w-0 flex-1",
                  // All words of the task are in the list.
                  isBar ? "truncate" : "font-medium wrap-anywhere",
                )}
              >
                {title}
              </span>{" "}
              {total > 0 && !(showsPresent && isAllDone) && (
                <span
                  data-slot="agent-plan-count"
                  className="shrink-0 text-muted-foreground text-xs tabular-nums"
                >
                  {count}
                </span>
              )}
              <ChevronDownIcon
                aria-hidden="true"
                data-slot="agent-plan-arrow"
                className={cn(
                  "size-4 shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none",
                  open !== isBar && "rotate-180",
                )}
              />
            </CollapsibleTrigger>
            {!isBar && !isDraft && total > 0 && (
              <Progress
                aria-labelledby={`${id}title`}
                value={done}
                max={total}
                getAriaValueText={() => count}
                className="px-4 pb-1 [&_[data-slot=progress-track]]:h-1"
              />
            )}
          </>
        ),
      },
      ref,
    );
  },
);

export interface AgentPlanItemOwnProps {
  title: ReactNode;
  /** Default `"pending"`. */
  status?: AgentPlanTaskStatus | undefined;
  /** What there is to say about it, in a few words. */
  note?: ReactNode | undefined;
  /** Whether it was finished and has begun anew. Default `false`. */
  again?: boolean | undefined;
  /** What stands below it, such as an `ol` of its own parts. */
  children?: ReactNode | undefined;
}

export type AgentPlanItemProps = Omit<PartProps<"li">, keyof AgentPlanItemOwnProps> &
  AgentPlanItemOwnProps;

/** These are to be seen: the others show in the mark and in how the title looks. */
const spoken = new Set<AgentPlanTaskStatus>(["waiting", "error", "stopped", "skipped"]);
const noteClasses = "text-muted-foreground text-xs/5";

/** One task and its state. AgentPlanList draws them from `items`; this is for a list of your own. */
export const AgentPlanItem = forwardRef<HTMLElement, AgentPlanItemProps>(function AgentPlanItem(
  { title, status = "pending", note, again = false, children, ...props },
  ref,
) {
  const { labels } = usePlan("AgentPlanItem");
  const words = [again && labels.again, spoken.has(status) && labels.status(status)].filter(
    Boolean,
  );
  return usePart(
    "li",
    "agent-plan-item",
    "relative flex min-w-0 gap-2.5 py-1.5",
    {
      ...props,
      children: (
        <>
          <Mark status={status} className="mt-px" />
          <div data-slot="agent-plan-item-text" className="min-w-0 flex-1">
            <span
              data-slot="agent-plan-item-title"
              className={cn(
                "me-1 wrap-anywhere",
                (status === "done" || status === "skipped") && "text-muted-foreground",
                status === "skipped" && "line-through",
                status === "running" && "font-medium",
              )}
            >
              {title}
            </span>{" "}
            {!spoken.has(status) && (
              <span data-slot="agent-plan-item-state" className="sr-only">
                {labels.status(status)}
              </span>
            )}
            {words.length > 0 && (
              <span
                data-slot="agent-plan-item-state"
                className={cn(noteClasses, status === "error" && "text-destructive")}
              >
                {words.join(" · ")}
              </span>
            )}
            {note != null && (
              <div data-slot="agent-plan-item-note" className={cn(noteClasses, "wrap-anywhere")}>
                {note}
              </div>
            )}
            {children}
          </div>
        </>
      ),
    },
    ref,
    { "data-status": status, "aria-current": status === "running" ? "step" : undefined },
  );
});

/** The parts of a task, however deep. */
function Parts({ items }: { items: readonly ShownTask[] | undefined }) {
  if (!items?.length) return null;
  return (
    // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without marks for none
    <ol role="list" data-slot="agent-plan-parts" className="flex min-w-0 flex-col pt-1">
      {items.map(({ id, items: parts, ...task }) => (
        <AgentPlanItem key={id} {...task} className="py-1">
          <Parts items={parts} />
        </AgentPlanItem>
      ))}
    </ol>
  );
}

let added = 0;
/** Called in events only. */
const newTask = (): AgentPlanTask => ({
  id: `added-${Date.now().toString(36)}-${++added}`,
  title: "",
  status: "pending",
});

export type AgentPlanListProps = CollapsibleContentProps;

/** The tasks, which fold. Children, as AgentPlanItems, take the place of `items`. */
export const AgentPlanList = forwardRef<HTMLDivElement, AgentPlanListProps>(function AgentPlanList(
  { children, className, ...props },
  ref,
) {
  const { variant, label } = usePlan("AgentPlanList");
  const list = children ? <List>{children}</List> : <Tasks />;
  return (
    <CollapsibleContent
      ref={ref}
      // A class of Collapsible's comes last here, which only the caller's own may beat.
      className={mergeClassName("min-w-0", className)}
      {...props}
    >
      {variant === "bar" ? (
        <ScrollBox
          axis="y"
          label={label}
          className="max-h-(--glowyx-agent-plan-list-height,--spacing(72)) px-3 py-2"
        >
          {list}
        </ScrollBox>
      ) : (
        <div data-slot="agent-plan-body" className="px-4 pt-1.5 pb-3">
          {list}
        </div>
      )}
    </CollapsibleContent>
  );
});

const List = forwardRef<HTMLOListElement, { children: ReactNode }>(function List(props, ref) {
  return (
    <ol
      ref={ref}
      // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without marks for none
      role="list"
      data-slot="agent-plan-list"
      className="flex min-w-0 flex-col"
      {...props}
    />
  );
});

/** A row of the list's own: more tasks before or after those that show. */
function More({
  isOpen,
  onClick,
  children,
}: {
  isOpen: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      variant="link"
      size="sm"
      aria-expanded={isOpen}
      className="h-7 self-start px-0 ps-7 text-muted-foreground text-xs"
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function Tasks() {
  const { variant, status, shown, items, setItems, remove, canEdit, limit, labels } =
    usePlan("AgentPlanList");
  const [earlier, setEarlier] = useState(false);
  const [later, setLater] = useState(false);
  const { start, end } =
    status === "draft" ? { start: 0, end: shown.length } : planWindow(shown, limit);
  const tasks = shown.slice(earlier ? 0 : start, later ? undefined : end);

  // Only what hasn't begun moves, and only among its like: the others keep their places.
  const movable = canEdit ? items.filter((task) => task.status === "pending") : [];
  const nameOf = (id: string) => items.find((task) => task.id === id)?.title || labels.unnamed;
  const order = useDragOrder({
    groups: [{ id: "plan", items: movable.map(({ id }) => id) }],
    disabled: !canEdit,
    itemLabel: nameOf,
    labels: { moved: ({ item, position, count }) => labels.moved(item, position, count) },
    onMove: ({ from, to }) => {
      // It may go behind the part that shows, and the focus with it.
      const place = shown.findIndex(({ id }) => id === movable[to.index]?.id);
      if (place >= end) setLater(true);
      if (place < start) setEarlier(true);
      const moved = moveItem(movable, from.index, to.index);
      setItems(items.map((task) => (movable.includes(task) ? (moved.shift() ?? task) : task)));
    },
  });

  // ---- The focus follows what was added, and stays near what was removed.
  const body = useRef<HTMLDivElement>(null);
  const wanted = useRef<{ id: string | undefined; part: "title" | "remove" } | null>(null);
  useIsomorphicLayoutEffect(() => {
    const target = wanted.current;
    // An owner may take a new task later, or never.
    if (!target || (target.id !== undefined && items.every(({ id }) => id !== target.id))) return;
    wanted.current = null;
    // By then people may be at work in another place.
    const { activeElement, body: page } = body.current?.ownerDocument ?? {};
    if (activeElement !== page && !body.current?.contains(activeElement ?? null)) return;
    const rows = Array.from(body.current?.querySelectorAll<HTMLElement>("[data-task]") ?? []);
    const row = rows.find((element) => element.dataset.task === target.id);
    const found = row?.querySelector<HTMLElement>(`[data-agent-plan-${target.part}]`);
    (found ?? body.current?.querySelector<HTMLElement>("[data-agent-plan-add]"))?.focus();
    // A browser would begin before the first letter.
    if (found instanceof HTMLTextAreaElement) {
      found.setSelectionRange(found.value.length, found.value.length);
    }
  });

  const add = (after?: string) => {
    const task = newTask();
    const at = after === undefined ? items.length : items.findIndex(({ id }) => id === after) + 1;
    setItems([...items.slice(0, at), task, ...items.slice(at)]);
    // It may stand behind the part that shows.
    if (at >= end) setLater(true);
    wanted.current = { id: task.id, part: "title" };
  };
  const takeOut = (id: string, part: "title" | "remove") => {
    const place = movable.findIndex((task) => task.id === id);
    const [before, after] = [movable[place - 1], movable[place + 1]];
    const near = part === "title" ? (before ?? after) : (after ?? before);
    remove(id);
    wanted.current = { id: near?.id, part };
  };

  const { ref: listRef } = order.groupProps("plan");
  return (
    <div ref={body} data-slot="agent-plan-tasks" className="@container/plan flex min-w-0 flex-col">
      {start > 0 && (
        <More isOpen={earlier} onClick={() => setEarlier(!earlier)}>
          {earlier ? labels.hideEarlier : labels.showEarlier(start)}
        </More>
      )}
      <List ref={listRef as Ref<HTMLOListElement>}>
        {tasks.map(({ id, items: parts, ...task }) => {
          const place = movable.findIndex((it) => it.id === id);
          if (place < 0) {
            return (
              <AgentPlanItem key={id} {...task}>
                <Parts items={parts} />
              </AgentPlanItem>
            );
          }
          const moves = order.moves(id);
          const name = nameOf(id);
          const { ref, onPointerDown, onMouseDown, style } = order.handleProps(id);
          const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
            if (event.nativeEvent.isComposing) return;
            const { value } = event.currentTarget;
            if (event.key === "Enter") {
              // Not the form around it.
              event.preventDefault();
              if (value.trim()) add(id);
            } else if (event.key === "Backspace" && !value && movable.length > 1) {
              event.preventDefault();
              // Held down to empty the field, it stops there.
              if (!event.repeat) takeOut(id, "title");
            }
          };
          return (
            <li
              key={id}
              {...order.itemProps(id)}
              data-task={id}
              data-slot="agent-plan-item"
              data-status={task.status}
              className={cn(
                "min-w-0 rounded-md py-0.5 data-dragging:shadow-lg",
                variant === "bar" ? "data-dragging:bg-muted" : "data-dragging:bg-card",
              )}
            >
              <div
                data-slot="agent-plan-edit"
                className="flex min-w-0 items-start gap-0.5 [&>button]:my-1"
              >
                {/* For a pointer, where there is room. The two arrows do the same for everybody. */}
                <span
                  {...{ ref, onPointerDown, onMouseDown, style }}
                  aria-hidden="true"
                  data-slot="agent-plan-grip"
                  className="hidden h-8 w-6 shrink-0 cursor-(--glowyx-cursor-drag,grab) @3xs/plan:flex touch-none items-center justify-center text-muted-foreground"
                >
                  <GripVerticalIcon data-slot="agent-plan-grip-icon" className="size-4" />
                </span>
                {/* Of one line, and of more where a title needs them. */}
                <Textarea
                  autoGrow
                  rows={1}
                  variant={variant === "bar" ? "outline" : "soft"}
                  data-agent-plan-title=""
                  aria-label={labels.title(place + 1)}
                  className="me-1 min-h-8 min-w-0 flex-1 resize-none px-2.5 py-1.25"
                  placeholder={labels.unnamed}
                  value={task.title}
                  autoComplete="off"
                  onKeyDown={onKeyDown}
                  onValueChange={(text) => {
                    // What is pasted may have several lines. A row of spaces is tried from its first.
                    const title = text.replace(/(?<!\s)\s*\n\s*/g, " ");
                    setItems(items.map((it) => (it.id === id ? { ...it, title } : it)));
                  }}
                />
                {(["back", "forward"] as const).map((way) => {
                  const move = moves.find(({ key }) => key === way);
                  const Arrow = way === "back" ? ArrowUpIcon : ArrowDownIcon;
                  return (
                    <Button
                      key={way}
                      variant="ghost"
                      size="icon-xs"
                      aria-label={(way === "back" ? labels.moveUp : labels.moveDown)(name)}
                      // At the end of its way it keeps the focus.
                      disabled={!move}
                      focusableWhenDisabled
                      onClick={() => move?.run()}
                    >
                      <Arrow />
                    </Button>
                  );
                })}
                <Button
                  variant="ghost"
                  size="icon-xs"
                  data-agent-plan-remove=""
                  aria-label={labels.remove(name)}
                  onClick={() => takeOut(id, "remove")}
                >
                  <XIcon />
                </Button>
              </div>
              {(task.again || task.note != null || !!parts?.length) && (
                <div data-slot="agent-plan-edit-more" className="ps-2.5 @3xs/plan:ps-9">
                  {task.again && (
                    <div data-slot="agent-plan-item-state" className={noteClasses}>
                      {labels.again}
                    </div>
                  )}
                  {task.note != null && (
                    <div
                      data-slot="agent-plan-item-note"
                      className={cn(noteClasses, "wrap-anywhere")}
                    >
                      {task.note}
                    </div>
                  )}
                  <Parts items={parts} />
                </div>
              )}
            </li>
          );
        })}
      </List>
      {end < shown.length && (
        <More isOpen={later} onClick={() => setLater(!later)}>
          {later ? labels.hideLater : labels.showLater(shown.length - end)}
        </More>
      )}
      {canEdit && (
        <Button
          variant="ghost"
          size="sm"
          data-agent-plan-add=""
          className="mt-1 self-start px-2"
          onClick={() => add()}
        >
          <PlusIcon />
          {labels.add}
        </Button>
      )}
      {order.region}
    </div>
  );
}

export type AgentPlanActionsProps = PartProps<"div">;

/** The buttons of a draft: yours, and Start when the plan has `onApprove`. It draws nothing later. */
export const AgentPlanActions = forwardRef<HTMLElement, AgentPlanActionsProps>(
  function AgentPlanActions({ children, ...props }, ref) {
    const { status, variant, open, labels, items, start, starting, error } =
      usePlan("AgentPlanActions");
    const row = usePart(
      "div",
      "agent-plan-actions",
      cn(
        "flex min-w-0 flex-wrap items-center justify-end gap-2",
        variant === "bar" ? "px-3 pb-2" : "px-4 pb-4",
      ),
      {
        ...props,
        children: (
          <>
            {error != null && (
              <p
                role="alert"
                data-slot="agent-plan-error"
                className="me-auto text-destructive text-xs/5 wrap-anywhere"
              >
                {labels.failed(error)}
              </p>
            )}
            {children}
            {start && (
              <Button
                size="sm"
                loading={starting}
                disabled={!items.some(({ title }) => title.trim())}
                onClick={start}
              >
                {labels.start}
              </Button>
            )}
          </>
        ),
      },
      ref,
    );
    if (status !== "draft" || (!start && !children)) return null;
    return variant === "bar" && !open ? null : row;
  },
);
