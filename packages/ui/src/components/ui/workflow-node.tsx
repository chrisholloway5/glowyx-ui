"use client";

import { cn } from "cn";
import { EllipsisIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type PointerEvent,
  type ReactNode,
  useContext,
  useMemo,
} from "react";
import { useElapsed } from "../../hooks/use-elapsed.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { formatElapsed } from "../../lib/format-usage.js";
import { cobalt } from "../../lib/glow.js";
import {
  isActive,
  type RunStatus,
  runStatusIconClasses,
  runStatusIcons,
  runStatusLabels,
  toRunStatus,
} from "../../lib/run-status.js";
import type { InstantLike } from "../../lib/time-zone.js";
import { WorkflowNodeContext } from "../../lib/workflow-node-context.js";
import { BorderBeam } from "../effects/border-beam.js";
import { Button } from "./button.js";
import { Menu, MenuContent, MenuTrigger } from "./menu.js";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.js";

type Tone = "default" | "primary" | "chart-1" | "chart-2" | "chart-3" | "chart-4" | "chart-5";
type Side = "start" | "end" | "top" | "bottom";

export interface WorkflowNodeLabels {
  /** The step's name for screen readers. Default: title, kind and state with commas between them. */
  name: (step: { title: string; kind: string; state: string | undefined }) => string;
  /** The word for a step that is left out. Default `"Left out"`. */
  disabled: string;
  /** The name of the button that opens the menu. Default `"Actions for Sort the mail"`. */
  actions: (title: string) => string;
  /** The name of the box that holds a whole error. Default `"What went wrong"`. */
  error: string;
  /** What a way in is called that has no label. Default `"In"`. */
  in: string;
  /** What a way out is called that has no label. Default `"Out"`. */
  out: string;
  /** A way in and the steps before it. Default `"In, comes from Read the mail"`. */
  comesFrom: (port: string, steps: readonly string[]) => string;
  /** A way out and the steps after it. Default `"Yes, leads to Send reply"`. */
  leadsTo: (port: string, steps: readonly string[]) => string;
  /** Said of a port that takes no more joints. Default `"In, comes from Read the mail, takes no more"`. */
  full: (name: string) => string;
  /** Said of a required port that nothing is joined to. Default `"In, needs a joint"`. */
  missing: (port: string) => string;
}

const list = (steps: readonly string[]) => (steps.length > 0 ? steps.join(", ") : "nothing yet");

const defaultLabels: WorkflowNodeLabels = {
  name: ({ title, kind, state }) => [title, kind, state].filter(Boolean).join(", "),
  disabled: "Left out",
  actions: (title) => `Actions for ${title}`,
  error: "What went wrong",
  in: "In",
  out: "Out",
  comesFrom: (port, steps) => `${port}, comes from ${list(steps)}`,
  leadsTo: (port, steps) => `${port}, leads to ${list(steps)}`,
  full: (name) => `${name}, takes no more`,
  missing: (port) => `${port}, needs a joint`,
};

interface NodeState {
  icon: ReactNode;
  title: string;
  kind: string;
  /** The state in words, if there is one. */
  state: string | undefined;
  status: RunStatus | undefined;
  tone: Tone;
  size: "sm" | "md";
  disabled: boolean;
  error: ReactNode;
  actions: ReactNode;
  labels: WorkflowNodeLabels;
}

const NodeContext = createContext<NodeState | null>(null);

function useNode(part: string): NodeState {
  const state = useContext(NodeContext);
  if (!state) throw new Error(`Glowyx UI: ${part} must be used inside a WorkflowNode.`);
  return state;
}

export interface WorkflowNodeOwnProps {
  /** What the step does, in a few words. It names the step. */
  title: string;
  /** What sort of step it is, in a word: "Model", "Tool", "Condition". */
  kind: string;
  /** An icon for the sort of step, in the tile at the start. */
  icon?: ReactNode | undefined;
  /** How far it is in a run. Without it no state is shown, as while the flow is being built. */
  status?: RunStatus | undefined;
  /** Your own words for the states. Those you leave out stay in English. */
  statusLabels?: { readonly [Status in RunStatus]?: string | undefined } | undefined;
  /** What went wrong. One line of it takes the place of the kind, and a press on it shows the rest. */
  error?: ReactNode | undefined;
  /** Whether it is chosen. Default `false`. */
  selected?: boolean | undefined;
  /** Leaves it out of a run. What is in it can still be used. Default `false`. */
  disabled?: boolean | undefined;
  /** The colour of the icon's tile. Give each sort of step its own. Default `"default"`. */
  tone?: Tone | undefined;
  /** `sm` is 12rem wide, `md` 15rem. A width in `className` wins. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** What can be done with it: MenuItems, for a menu at the end of the header. */
  actions?: ReactNode | undefined;
  /** The part on top. Pass a WorkflowNodeHeader with children to add something to it. Default `<WorkflowNodeHeader />`. */
  header?: ReactNode | undefined;
  /** Draws one way in and one way out where there are no WorkflowPorts of your own. Default `true`. */
  showPorts?: boolean | undefined;
  /** Your own words. Those you leave out stay in English. */
  labels?: Partial<WorkflowNodeLabels> | undefined;
}

export type WorkflowNodeProps = WorkflowNodeOwnProps & Omit<PartProps<"div">, "title">;

/** What a state does to the edge. No state changes the size, or a flow would shift while it runs. */
const statusClasses: Partial<Record<RunStatus, string>> = {
  running: "border-[color-mix(in_oklab,--theme(--color-primary)_45%,--theme(--color-border))]",
  waiting:
    "border-[color-mix(in_oklab,--theme(--color-warning)_calc(65%_+_35%_*_var(--glow-dark,0)),--theme(--color-warning-foreground))]",
  error: "border-destructive",
};

/** One step of a workflow. In a WorkflowCanvas its header drags it and its ports join it to others. */
export const WorkflowNode = forwardRef<HTMLElement, WorkflowNodeProps>(function WorkflowNode(
  {
    title,
    kind,
    icon,
    status: asked,
    statusLabels,
    error,
    selected = false,
    disabled = false,
    tone = "default",
    size = "md",
    actions,
    header = <WorkflowNodeHeader />,
    showPorts = true,
    labels: ownLabels,
    children,
    ...props
  },
  ref,
) {
  const hasError = error != null && error !== false && error !== "" && !disabled;
  const known = asked ?? (hasError ? "error" : undefined);
  const status = disabled || known === undefined ? undefined : toRunStatus(known);
  const labels = useMemo(() => ({ ...defaultLabels, ...ownLabels }), [ownLabels]);
  const state = disabled
    ? labels.disabled
    : status && (statusLabels?.[status] ?? runStatusLabels[status]);
  const context: NodeState = {
    icon,
    title,
    kind,
    state,
    status,
    tone,
    size,
    disabled,
    error: hasError ? error : undefined,
    actions,
    labels,
  };
  return usePart(
    "div",
    "workflow-node",
    cn(
      "group/workflow-node relative flex min-w-0 max-w-full flex-col rounded-(--glowyx-workflow-node-radius,--theme(--radius-lg)) border border-border bg-card text-start text-card-foreground shadow-foreground/6 shadow-xs",
      "transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none",
      "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
      "[&:is(button,a)]:cursor-(--glowyx-cursor-action,pointer) [&:is(button,a)]:hover:border-input [&:is(button,a)]:hover:bg-muted",
      size === "sm"
        ? "w-(--glowyx-workflow-node-width,--spacing(48))"
        : "w-(--glowyx-workflow-node-width,--spacing(60))",
      status && statusClasses[status],
      disabled && "border-dashed border-input text-muted-foreground shadow-none",
      selected &&
        "border-primary ring-2 ring-primary forced-colors:outline-2 forced-colors:outline-[Highlight] forced-colors:outline-offset-1",
    ),
    {
      ...props,
      children: (
        <NodeContext.Provider value={context}>
          {header}
          {children}
          {showPorts && (
            <>
              <WorkflowPort type="in" className={standIn} data-default="" />
              <WorkflowPort type="out" className={standIn} data-default="" />
            </>
          )}
          {status === "running" && (
            <BorderBeam
              data-slot="workflow-node-light"
              colors={[cobalt]}
              length={120}
              width={1.5}
            />
          )}
        </NodeContext.Provider>
      ),
    },
    ref,
    {
      // As a button or a link it is named by what stands in it.
      ...(!props.render && { role: "group", "aria-label": labels.name({ title, kind, state }) }),
      "aria-current": selected || undefined,
      "data-size": size,
      "data-tone": tone,
      "data-status": status,
      "data-selected": selected ? "" : undefined,
      "data-disabled": disabled ? "" : undefined,
    },
  );
});

/** A port of our own gives way to any that the caller has put in, however deep. */
const standIn =
  "[[data-slot=workflow-node]:has([data-slot=workflow-port]:not([data-default]))>&]:hidden";

const toned =
  "bg-[color-mix(in_oklab,var(--glowyx-workflow-node-tone)_14%,transparent)] text-[color-mix(in_oklab,var(--glowyx-workflow-node-tone)_calc(54%_-_6%_*_var(--glow-dark,0)),--theme(--color-card-foreground))]";

const toneClasses: Record<Tone, string> = {
  default: "bg-muted text-foreground",
  primary: `[--glowyx-workflow-node-tone:--theme(--color-primary)] ${toned}`,
  "chart-1": `[--glowyx-workflow-node-tone:--theme(--color-chart-1)] ${toned}`,
  "chart-2": `[--glowyx-workflow-node-tone:--theme(--color-chart-2)] ${toned}`,
  "chart-3": `[--glowyx-workflow-node-tone:--theme(--color-chart-3)] ${toned}`,
  "chart-4": `[--glowyx-workflow-node-tone:--theme(--color-chart-4)] ${toned}`,
  "chart-5": `[--glowyx-workflow-node-tone:--theme(--color-chart-5)] ${toned}`,
};

const interactive =
  "a,button,input,select,textarea,label,summary,[role=button],[role=checkbox],[role=combobox],[role=slider],[role=switch],[contenteditable]";

export type WorkflowNodeHeaderProps = PartProps<"span">;

/** Icon, title, kind and state. What you put inside stands at its end, before the menu. */
export const WorkflowNodeHeader = forwardRef<HTMLElement, WorkflowNodeHeaderProps>(
  function WorkflowNodeHeader({ children, onPointerDown, ...props }, ref) {
    const node = useNode("WorkflowNodeHeader");
    const canvas = useContext(WorkflowNodeContext);
    const { icon, title, kind, state, status, tone, size, disabled, error, labels } = node;
    const small = size === "sm";
    const StatusIcon = status && runStatusIcons[status];
    const actions = node.actions || canvas?.menu;
    return usePart(
      "span",
      "workflow-node-header",
      cn(
        "flex min-w-0 items-start",
        small
          ? "gap-2 p-(--glowyx-workflow-node-pad,--spacing(2))"
          : "gap-2.5 p-(--glowyx-workflow-node-pad,--spacing(3))",
        // A finger that starts here moves the step and not the page.
        canvas &&
          "cursor-(--glowyx-cursor-drag,grab) touch-none select-none active:cursor-grabbing",
      ),
      {
        ...props,
        children: (
          <>
            {icon != null && icon !== false && (
              <span
                aria-hidden="true"
                data-slot="workflow-node-icon"
                className={cn(
                  "mt-0.5 flex shrink-0 items-center justify-center rounded-[calc(var(--radius)*0.5)] border border-transparent [print-color-adjust:exact] [&>svg:not([class*='size-'])]:size-3.5",
                  small ? "size-5.5" : "size-6",
                  toneClasses[tone],
                  disabled && "opacity-60 grayscale",
                )}
              >
                {icon}
              </span>
            )}
            <span data-slot="workflow-node-text" className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span
                data-slot="workflow-node-title"
                title={title}
                className={cn(
                  "wrap-anywhere line-clamp-2 font-medium",
                  small ? "text-[0.8125rem] leading-4" : "text-sm leading-[1.125rem]",
                )}
              >
                {title}
              </span>
              {error ? (
                <Popover>
                  <PopoverTrigger
                    data-slot="workflow-node-error"
                    // 24px high for a finger, in a line of 16.
                    className="-my-1 flex h-6 w-fit max-w-full cursor-(--glowyx-cursor-action,pointer) items-center gap-1 rounded-sm text-destructive text-xs focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                  >
                    {StatusIcon && (
                      <StatusIcon
                        aria-hidden="true"
                        data-slot="workflow-node-status-icon"
                        className="size-3 shrink-0"
                      />
                    )}
                    <span
                      data-slot="workflow-node-error-line"
                      className="min-w-0 truncate underline decoration-dotted underline-offset-2"
                    >
                      {error}
                    </span>
                  </PopoverTrigger>
                  <PopoverContent
                    aria-label={labels.error}
                    align="start"
                    className="wrap-anywhere whitespace-pre-wrap text-sm"
                  >
                    {error}
                  </PopoverContent>
                </Popover>
              ) : (
                <span
                  data-slot="workflow-node-meta"
                  className="flex h-4 min-w-0 items-center gap-1 text-muted-foreground text-xs"
                >
                  {/* It gives way first: a hair's breadth off the state would cut a letter of it. */}
                  <span data-slot="workflow-node-kind" className="min-w-0 shrink-[99999] truncate">
                    {kind}
                  </span>
                  {state && (
                    <>
                      <span aria-hidden="true">·</span>
                      {StatusIcon && status && (
                        <StatusIcon
                          aria-hidden="true"
                          data-slot="workflow-node-status-icon"
                          className={cn("size-3 shrink-0", runStatusIconClasses[status])}
                        />
                      )}
                      <span
                        data-slot="workflow-node-status"
                        className={cn(
                          "min-w-0 truncate",
                          (status === "waiting" || status === "error") &&
                            "font-medium text-foreground",
                        )}
                      >
                        {state}
                      </span>
                    </>
                  )}
                </span>
              )}
            </span>
            {children}
            {actions && (
              <Menu>
                <MenuTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={labels.actions(title)}
                      className={cn("shrink-0 text-muted-foreground", !small && "-me-1")}
                    />
                  }
                >
                  <EllipsisIcon aria-hidden="true" />
                </MenuTrigger>
                <MenuContent align="end">
                  {node.actions}
                  {canvas?.menu}
                </MenuContent>
              </Menu>
            )}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      {
        onPointerDown: (event: PointerEvent<HTMLSpanElement>) => {
          onPointerDown?.(event);
          if (!canvas || event.defaultPrevented) return;
          const { target, currentTarget } = event;
          // A menu that hangs in another place of the page bubbles up to here, in React.
          if (!currentTarget.contains(target as Node)) return;
          const control = (target as Element).closest(interactive);
          if (control && currentTarget.contains(control)) return;
          canvas.onHandlePointerDown(event);
        },
      },
    );
  },
);

export type WorkflowNodeContentProps = PartProps<"div">;

/** Any fields or text, and the ways of a step that divides the flow. A press in here starts no drag. */
export const WorkflowNodeContent = forwardRef<HTMLElement, WorkflowNodeContentProps>(
  function WorkflowNodeContent(props, ref) {
    const { size } = useNode("WorkflowNodeContent");
    return usePart(
      "div",
      "workflow-node-content",
      cn(
        "wrap-break-word flex min-w-0 flex-col gap-2 text-[0.8125rem] leading-5",
        size === "sm" ? "px-2 pb-2" : "px-3 pb-3",
      ),
      props,
      ref,
    );
  },
);

export interface WorkflowNodeFooterOwnProps {
  /** When the step began. The footer then says how long it has taken, or takes. */
  startedAt?: InstantLike | null | undefined;
  /** When it ended. */
  endedAt?: InstantLike | null | undefined;
  /** For the time. Default: the visitor's own. */
  locale?: Intl.LocalesArgument | undefined;
}

export type WorkflowNodeFooterProps = WorkflowNodeFooterOwnProps & PartProps<"div">;

/** One line below a rule: the result, and the time at its end. It is as high before there is any. */
export const WorkflowNodeFooter = forwardRef<HTMLElement, WorkflowNodeFooterProps>(
  function WorkflowNodeFooter({ startedAt, endedAt, locale: ownLocale, children, ...props }, ref) {
    const { size, status } = useNode("WorkflowNodeFooter");
    const locale = useFormatLocale(ownLocale);
    const elapsed = useElapsed(startedAt, {
      endedAt,
      running: status !== undefined && isActive(status),
    });
    return usePart(
      "div",
      "workflow-node-footer",
      cn(
        "flex min-h-8 min-w-0 items-center gap-2 border-border border-t text-muted-foreground text-xs",
        size === "sm" ? "px-2" : "px-3",
      ),
      {
        ...props,
        children: (
          <>
            <span data-slot="workflow-node-result" className="min-w-0 flex-1 truncate">
              {children}
            </span>
            {startedAt != null && (
              <span data-slot="workflow-node-time" className="relative shrink-0 tabular-nums">
                <span aria-hidden="true" suppressHydrationWarning>
                  {formatElapsed(elapsed, { locale })}
                </span>
                <span
                  data-slot="workflow-node-time-words"
                  className="sr-only"
                  suppressHydrationWarning
                >
                  {formatElapsed(elapsed, { locale, long: true })}
                </span>
              </span>
            )}
          </>
        ),
      },
      ref,
    );
  },
);

export interface WorkflowPortOwnProps {
  /** Its name in your data, when a step has more than one of its type. It is written to `data-port`. */
  id?: string | undefined;
  /** Whether joints arrive here or leave. */
  type: "in" | "out";
  /**
   * What the way is called, such as "Yes". At the start and at the end the port is then a row with
   * this word in it: put it straight into WorkflowNodeContent.
   */
  label?: string | undefined;
  /** The edge it stands on. Default: `"start"` for a way in, `"end"` for a way out. */
  side?: Side | undefined;
  /** Whether the step can't run without a joint here. A canvas marks it once somebody tries. Default `false`. */
  required?: boolean | undefined;
  /** How many joints it takes. Default: any number. */
  limit?: number | undefined;
  /** Fills the dot, as for a port with a joint. Default: what the canvas knows. */
  joined?: boolean | undefined;
  /** Marks it as one that needs a joint. Default: what the canvas knows. */
  invalid?: boolean | undefined;
}

export type WorkflowPortProps = WorkflowPortOwnProps & Omit<PartProps<"div">, "id">;

/** The middle of the dot lies on the middle of the edge's line. */
const sideClasses: Record<Side, string> = {
  start: "start-[-0.5px] top-1/2 -ms-3 -mt-3",
  end: "end-[-0.5px] top-1/2 -me-3 -mt-3",
  top: "start-1/2 top-[-0.5px] -ms-3 -mt-3",
  bottom: "bottom-[-0.5px] start-1/2 -ms-3 -mb-3",
};

/** A point where joints arrive or leave. Drawn only, unless the step stands in a WorkflowCanvas. */
export const WorkflowPort = forwardRef<HTMLElement, WorkflowPortProps>(function WorkflowPort(
  {
    id,
    type,
    label,
    side = type === "in" ? "start" : "end",
    required = false,
    limit,
    joined: ownJoined,
    invalid: ownInvalid,
    children,
    ...props
  },
  ref,
) {
  const { size, labels } = useNode("WorkflowPort");
  const canvas = useContext(WorkflowNodeContext);
  const steps = canvas?.jointsOf({ id, type }) ?? [];
  const joined = ownJoined ?? steps.length > 0;
  const invalid = ownInvalid ?? (required && canvas?.tried === true && steps.length === 0);
  const full = canvas !== null && limit !== undefined && steps.length >= limit;
  const near = canvas?.near?.type === type && canvas.near.id === id;
  const isRow = (side === "start" || side === "end") && (label !== undefined || children != null);

  const word = label ?? labels[type];
  let name = invalid
    ? labels.missing(word)
    : type === "in"
      ? labels.comesFrom(word, steps)
      : labels.leadsTo(word, steps);
  if (full) name = labels.full(name);

  const dot = (
    <span
      data-slot="workflow-port-dot"
      className={cn(
        "flex size-2.5 items-center justify-center rounded-full border border-input bg-background transition-[scale] duration-150 [print-color-adjust:exact] motion-reduce:transition-none",
        "forced-colors:border-[CanvasText]",
        canvas && !full && "group-hover/workflow-port:scale-140",
        joined &&
          "border-muted-foreground bg-muted-foreground forced-colors:bg-[CanvasText] forced-colors:forced-color-adjust-none",
        near && "scale-160 border-primary bg-primary",
        // Larger, with a sign in it: the red alone would say it to some people only.
        invalid &&
          "size-3.5 border-destructive bg-destructive font-bold text-[0.625rem] text-destructive-foreground leading-none before:content-['!'] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
      )}
    />
  );
  /** What a canvas and your own styles find it by. */
  const facts = {
    "data-port": id,
    "data-type": type,
    "data-side": side,
    "data-limit": limit,
    "data-joined": joined ? "" : undefined,
    "data-invalid": invalid ? "" : undefined,
    "data-full": full ? "" : undefined,
  };
  const area = canvas
    ? {
        role: "img",
        "aria-label": name,
        onPointerDown: (event: PointerEvent<HTMLElement>) => {
          if (!full && !event.defaultPrevented) canvas.onPortPointerDown({ id, type }, event);
        },
      }
    : { "aria-hidden": true };
  // 24px for a finger and the pointer, round a dot of 10.
  const areaClasses = cn(
    "group/workflow-port absolute z-1 flex size-6 items-center justify-center",
    sideClasses[side],
    canvas
      ? full
        ? "cursor-(--glowyx-cursor-disabled,not-allowed)"
        : "cursor-crosshair touch-none"
      : "pointer-events-none",
  );

  return usePart(
    "div",
    "workflow-port",
    isRow
      ? cn(
          "relative flex min-h-6 min-w-0 items-center gap-2",
          size === "sm" ? "-mx-2 px-2" : "-mx-3 px-3",
          side === "end" ? "justify-end" : "justify-start",
        )
      : areaClasses,
    {
      ...props,
      children: isRow ? (
        <>
          {side === "start" && label !== undefined && <PortLabel>{label}</PortLabel>}
          {children != null && (
            <div data-slot="workflow-port-text" className="wrap-break-word min-w-0 flex-1">
              {children}
            </div>
          )}
          {side === "end" && label !== undefined && <PortLabel>{label}</PortLabel>}
          <span data-slot="workflow-port-area" {...area} className={areaClasses}>
            {dot}
          </span>
        </>
      ) : (
        dot
      ),
    },
    ref,
    isRow ? facts : { ...facts, ...area },
  );
});

function PortLabel({ children }: { children: string }) {
  return (
    <span
      data-slot="workflow-port-label"
      className="wrap-break-word min-w-0 max-w-1/2 shrink-0 font-medium text-muted-foreground"
    >
      {children}
    </span>
  );
}
