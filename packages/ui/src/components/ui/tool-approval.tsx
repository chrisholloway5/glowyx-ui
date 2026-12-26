"use client";

import { cn } from "cn";
import {
  CheckIcon,
  ChevronDownIcon,
  HandIcon,
  type LucideIcon,
  OctagonAlertIcon,
  TimerOffIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type KeyboardEvent,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDeadline } from "../../hooks/use-deadline.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import type { InstantLike } from "../../lib/time-zone.js";
import { approvalTextParts } from "../../lib/tool-approval-text.js";
import { typeOf } from "../../lib/unwrap-element.js";
import { Button } from "./button.js";
import { Input } from "./input.js";
import { MenuRadioItem } from "./menu.js";
import { RelativeTime } from "./relative-time.js";
import { ScrollBox } from "./scroll-box.js";
import { SplitButton, SplitButtonAction, SplitButtonMenu } from "./split-button.js";
import { Textarea } from "./textarea.js";

export type ToolApprovalStatus = "waiting" | "allowed" | "denied" | "expired";
export type ToolApprovalRisk = "low" | "medium" | "high";

/** How far a yes goes: this once, or longer. */
export interface ToolApprovalScope {
  value: string;
  /** What the button says: "Allow once", "Allow in this chat". */
  label: string;
  /** What it covers, in a short sentence: "Every npm command until this chat ends." */
  description?: string | undefined;
}

/** What somebody allowed. */
export interface ToolApprovalAnswer {
  /** The chosen one of `scopes`, or `undefined` when there are none. */
  scope: string | undefined;
  /** What was corrected, by the `name` of its row, and nothing else: `{ ...input, ...values }`. */
  values: Record<string, string>;
}

/** All words that a Tool Approval writes. */
export interface ToolApprovalLabels {
  /** The line under the title. */
  risk: (risk: ToolApprovalRisk, reversible: boolean | undefined) => string;
  /** Names the box with the details while it scrolls. */
  details: string;
  /** What a screen reader hears when an approval appears. */
  needed: (title: string) => string;
  timeLeft: (seconds: number) => string;
  moreTime: string;
  allow: string;
  deny: string;
  /** Names the arrow that opens the scopes. */
  scopes: string;
  /** The label of the field for `confirmText`. */
  confirm: (text: ReactNode) => ReactNode;
  confirmMissing: (text: string) => string;
  /** The label of the field that `denyWithReason` opens. */
  reason: string;
  back: string;
  /** Marks a row that is `changed`. */
  changed: string;
  /** Stands beside the buttons while they are locked, since the details have just changed. */
  updated: string;
  /** Under a corrected value, when a new one comes after the correction. */
  suggested: (value: string) => string;
  corrected: string;
  /** When the answer couldn't be sent. */
  failed: (error: unknown) => string;
  /** The receipt's first words. */
  settled: (status: Exclude<ToolApprovalStatus, "waiting">, by: string | undefined) => string;
  /** Who decided, when it was here and `by` doesn't say. */
  you: string;
  corrections: (labels: readonly string[]) => string;
  showDetails: string;
  hideDetails: string;
  askAgain: string;
}

const riskWords = { low: "Low risk", medium: "Medium risk", high: "High risk" };
const settledWords = { allowed: "Allowed", denied: "Denied" };

const english: ToolApprovalLabels = {
  risk: (risk, reversible) =>
    reversible === undefined
      ? riskWords[risk]
      : `${riskWords[risk]}, ${reversible ? "can be undone" : "can’t be undone"}`,
  details: "What it will do",
  needed: (title) => `Approval needed: ${title}`,
  timeLeft: (seconds) =>
    seconds > 60 ? `${Math.ceil(seconds / 60)} min left to answer` : `${seconds} s left to answer`,
  moreTime: "More time",
  allow: "Allow",
  deny: "Deny",
  scopes: "Other ways to allow",
  confirm: (text) => <>Type {text} to allow this</>,
  confirmMissing: (text) => `Type “${text}” first.`,
  reason: "What should it do instead?",
  back: "Back",
  changed: "Changed",
  updated: "The details have changed. Read them again.",
  suggested: (value) => `New suggestion: ${value}`,
  corrected: "Corrected by you",
  failed: (error) =>
    (error instanceof Error && error.message) || "Your answer couldn’t be sent. Try again.",
  settled: (status, by) =>
    status === "expired"
      ? "Expired, nothing was done"
      : `${settledWords[status]}${by ? ` by ${by}` : ""}`,
  you: "you",
  corrections: (labels) => `Corrected: ${labels.join(", ")}`,
  showDetails: "Show details",
  hideDetails: "Hide details",
  askAgain: "Ask again",
};

/** How long the buttons rest after a change, in milliseconds. */
const LOCK = 800;
/** From here on what is left is counted in seconds, and read out once. */
const LAST = 60_000;
const tick = (left: number) => (left > LAST ? LAST : 1000);

/** Marks what we write among the details, so that it doesn't pass for a change of them. */
const own = { "data-tool-approval-own": "" };

/** What the title and the details say now, without our own notes. */
function readDetails(root: HTMLElement): string {
  return Array.from(
    root.querySelectorAll("[data-slot=tool-approval-title],[data-slot=tool-approval-details]"),
    (part) => {
      const copy = part.cloneNode(true) as Element;
      for (const note of copy.querySelectorAll("[data-tool-approval-own]")) note.remove();
      return copy.textContent;
    },
  ).join("\n");
}

const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | undefined)?.then === "function";

interface Edit {
  value: string;
  label: string;
  /** What was asked when the correction began. */
  from: string;
}

/** Keeps Enter in a field from sending a form around it. */
const holdEnter = (event: KeyboardEvent) => {
  if (event.key === "Enter") event.preventDefault();
};

/** What was pressed. It is `pending` until the handler's promise is settled. */
interface Decision extends ToolApprovalAnswer {
  kind: "allow" | "deny";
  pending: boolean;
  at: number;
  /** The labels of the corrected rows. */
  corrected: string[];
  reason: string | undefined;
}

export interface ToolApprovalOwnProps {
  /**
   * Where the request stands. Left out, the component keeps it: a press on a button answers, and an
   * `expiresAt` that has passed ends it. Given, it is yours, and the buttons stay locked after a press
   * until it changes.
   */
  status?: ToolApprovalStatus | undefined;
  /** How much can go wrong. `"high"` offers the first of `scopes` only. Default `"low"`. */
  risk?: ToolApprovalRisk | undefined;
  /** Whether it can be undone, which is written beside the risk. Left out, nothing is said. */
  reversible?: boolean | undefined;
  /** Runs when it is allowed. A promise keeps the button busy; if it rejects, people can answer again. */
  onAllow?: ((answer: ToolApprovalAnswer) => unknown) | undefined;
  /** Runs when it is denied, with the reason if one was given. It may return a promise too. */
  onDeny?: ((answer: { reason: string | undefined }) => unknown) | undefined;
  /** How far a yes can go, the narrowest first and the widest last. With two or more, a menu offers them. */
  scopes?: readonly ToolApprovalScope[] | undefined;
  /** The scope that is chosen at first. The last and widest one isn't taken. Default the first. */
  defaultScope?: string | undefined;
  /** A word that has to be typed before Allow works, such as the name of what will be deleted. */
  confirmText?: string | undefined;
  /** Deny first asks what to do instead. Default `false`. */
  denyWithReason?: boolean | undefined;
  /** When it is too late to answer. Shows what is left. */
  expiresAt?: InstantLike | null | undefined;
  /** Runs once when that moment has passed without an answer. */
  onExpire?: (() => void) | undefined;
  /** Shows a button that asks for more time. Pass a later `expiresAt`, or `null` for no limit. */
  onExtend?: (() => void) | undefined;
  /** Shows a button in the receipt of an expired request. */
  onAskAgain?: (() => void) | undefined;
  /** The room, the text and the buttons. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The words, for another language. */
  labels?: Partial<ToolApprovalLabels> | undefined;
}

export type ToolApprovalProps = PartProps<"div"> & ToolApprovalOwnProps;

/** The state of one request, which all its parts share. */
function useApproval({
  status: statusProp,
  risk = "low",
  reversible,
  onAllow,
  onDeny,
  scopes = [],
  defaultScope,
  confirmText,
  denyWithReason = false,
  expiresAt,
  onExpire,
  onExtend,
  onAskAgain,
  size = "md",
  labels: ownLabels,
}: ToolApprovalOwnProps) {
  const labels = { ...english, ...ownLabels };
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const { announce, region } = useAnnounce();

  const [ownStatus, setOwnStatus] = useState<ToolApprovalStatus>("waiting");
  const [decision, setDecision] = useState<Decision | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [edits, setEdits] = useState<Readonly<Record<string, Edit>>>({});
  const [typed, setTyped] = useState("");
  const [isMissing, setMissing] = useState(false);
  const [denying, setDenying] = useState(false);
  const [open, setOpen] = useState(false);

  const given = statusProp ?? ownStatus;
  const deadline = useDeadline(
    given === "waiting" && !decision && expiresAt != null ? new Date(expiresAt) : null,
    { tick, onExpire },
  );
  const status = given === "waiting" && deadline.expired ? "expired" : given;
  const waiting = status === "waiting";

  // A request that is asked again begins anew.
  const [lastStatus, setLastStatus] = useState(status);
  if (lastStatus !== status) {
    setLastStatus(status);
    setOpen(false);
    if (waiting) {
      setDecision(null);
      setError(null);
      setEdits({});
      setTyped("");
      setMissing(false);
      setDenying(false);
    }
  }

  // ---- The scope. The widest one takes a choice.
  const offered = risk === "high" ? scopes.slice(0, 1) : scopes;
  const [chosen, setChosen] = useState(() => {
    const index = scopes.findIndex(({ value }) => value === defaultScope);
    return index < scopes.length - 1 ? scopes[index]?.value : undefined;
  });
  const scope = offered.find(({ value }) => value === chosen) ?? offered[0];

  // ---- One answer. The ref knows it at once, and not only after a render.
  const answering = useRef<object | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (waiting) answering.current = null;
  }, [waiting]);

  const readTitle = () =>
    root.current?.querySelector("[data-slot=tool-approval-title]")?.textContent ?? "";

  const locked = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [isLocked, setLocked] = useState(false);
  /** Set when the details changed while an answer was on its way. */
  const missed = useRef(false);
  const lock = () => {
    locked.current = true;
    setLocked(true);
    setTyped("");
    setMissing(false);
    announce(`${labels.needed(readTitle())}. ${labels.updated}`);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      locked.current = false;
      setLocked(false);
    }, LOCK);
  };
  /** Something else will be done now than people have read. */
  const touch = useStableCallback(() => {
    if (!waiting) return;
    if (decision) missed.current = true;
    else lock();
  });
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      locked.current = false;
      // It may only be hidden, and come back without the timer.
      setLocked(false);
    },
    [],
  );

  /** What is asked now, by the names of the fields that are there. */
  const asked = useRef(new Map<string, string>());

  const decide = (kind: Decision["kind"], reason?: string) => {
    if (!waiting || answering.current || locked.current) return;
    const allow = kind === "allow";
    if (allow && confirmText && typed.trim() !== confirmText.trim()) {
      setMissing(true);
      root.current?.querySelector<HTMLElement>("[data-tool-approval-confirm]")?.focus();
      return;
    }
    const token = {};
    answering.current = token;
    missed.current = false;
    const corrected = allow
      ? Object.entries(edits).filter(
          ([name, { value }]) => asked.current.has(name) && asked.current.get(name) !== value,
        )
      : [];
    const answer: ToolApprovalAnswer = {
      scope: allow ? scope?.value : undefined,
      values: Object.fromEntries(corrected.map(([name, { value }]) => [name, value])),
    };
    const done = () => {
      if (answering.current !== token) return;
      setDecision((last) => last && { ...last, pending: false });
      setOwnStatus(allow ? "allowed" : "denied");
    };
    const fail = (problem: unknown) => {
      if (answering.current !== token) return;
      answering.current = null;
      setDecision(null);
      setError(labels.failed(problem));
      if (missed.current) lock();
    };

    setError(null);
    setDecision({
      ...answer,
      kind,
      reason,
      pending: true,
      at: Date.now(),
      corrected: corrected.map(([, { label }]) => label),
    });
    try {
      const result = allow ? onAllow?.(answer) : onDeny?.({ reason });
      if (isPromise(result)) result.then(done, fail);
      else done();
    } catch (problem) {
      fail(problem);
    }
  };

  // ---- What is said, and where the focus goes.
  const { remaining } = deadline;
  const isLast = waiting && remaining !== null && remaining <= LAST;
  // When it appears, and once more in the last minute. Not for each second, or for another word.
  const remind = useStableCallback(() => {
    const left = isLast && remaining !== null && labels.timeLeft(Math.ceil(remaining / 1000));
    announce([labels.needed(readTitle()), left].filter(Boolean).join(". "));
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: isLast says when, remind what
  useEffect(() => {
    if (waiting) remind();
  }, [waiting, isLast, remind]);

  useFocusHandover(root, `${status} ${denying}`, () => {
    const next = !waiting ? "receipt" : denying ? "reason" : "deny";
    return root.current?.querySelector<HTMLElement>(`[data-tool-approval-${next}]`);
  });

  // What a request will do can be drawn by anything inside, so the page itself is watched.
  useEffect(() => {
    const element = root.current;
    if (!element || !waiting || typeof MutationObserver === "undefined") return;
    let known = readDetails(element);
    const observer = new MutationObserver(() => {
      const now = readDetails(element);
      if (now === known) return;
      known = now;
      touch();
    });
    observer.observe(element, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, [waiting, touch]);

  const lastRisk = useRef(risk);
  useEffect(() => {
    if (lastRisk.current !== risk) touch();
    lastRisk.current = risk;
  }, [risk, touch]);

  return {
    ...{ root, id, region, announce, labels, size, risk, reversible, status, waiting },
    ...{ offered, scope, setChosen, confirmText, denyWithReason, onExtend, onAskAgain },
    ...{ decision, decide, error, isLocked, touch, remaining },
    ...{
      edits,
      setEdits,
      asked,
      readTitle,
      typed,
      setTyped,
      isMissing,
      setMissing,
      denying,
      setDenying,
    },
    ...{ open, setOpen },
  };
}

type Approval = ReturnType<typeof useApproval>;
const ToolApprovalContext = createContext<Approval | null>(null);

function useContextOf(part: string): Approval {
  const approval = useContext(ToolApprovalContext);
  if (!approval) throw new Error(`Glowyx UI: ${part} must be inside a ToolApproval.`);
  return approval;
}

const sizeClasses = {
  sm: "gap-2.5 p-(--glowyx-tool-approval-pad,--spacing(3)) text-[0.8125rem]/5",
  md: "gap-3 p-(--glowyx-tool-approval-pad,--spacing(4)) text-sm",
};

const edgeClasses: Record<ToolApprovalRisk, string> = {
  low: "border-border",
  // Yellow has 1.6:1 on white, so it is a darker amber in light mode.
  medium:
    "border-border border-s-3 border-s-[color-mix(in_oklab,--theme(--color-warning)_calc(65%_+_35%_*_var(--glow-dark,0)),--theme(--color-warning-foreground))]",
  high: "border-border border-s-3 border-s-destructive",
};

/**
 * Asks a person before a tool runs. Holds a title, the receipt, the details and the buttons. Once it is
 * answered it folds into the receipt.
 */
export const ToolApproval = forwardRef<HTMLElement, ToolApprovalProps>(function ToolApproval(
  {
    status,
    risk,
    reversible,
    onAllow,
    onDeny,
    scopes,
    defaultScope,
    confirmText,
    denyWithReason,
    expiresAt,
    onExpire,
    onExtend,
    onAskAgain,
    size,
    labels,
    children,
    ...props
  },
  forwardedRef,
) {
  const approval = useApproval({
    ...{ status, risk, reversible, onAllow, onDeny, scopes, defaultScope, confirmText },
    ...{ denyWithReason, expiresAt, onExpire, onExtend, onAskAgain, size, labels },
  });
  const ref = useMergedRefs(approval.root, forwardedRef);
  return (
    <ToolApprovalContext.Provider value={approval}>
      {usePart(
        "div",
        "tool-approval",
        cn(
          "relative @container/approval flex w-full min-w-0 flex-col rounded-(--glowyx-tool-approval-radius,--theme(--radius-lg)) border text-card-foreground",
          sizeClasses[approval.size],
          approval.waiting
            ? ["bg-card shadow-foreground/6 shadow-xs", edgeClasses[approval.risk]]
            : "gap-1 border-border py-2.5",
        ),
        {
          ...props,
          children: (
            <>
              {children}
              {approval.region}
            </>
          ),
        },
        ref,
        {
          role: "group",
          "aria-labelledby": `${approval.id}title`,
          "aria-describedby": approval.waiting ? `${approval.id}risk` : undefined,
          "data-status": approval.status,
          "data-risk": approval.risk,
          "data-size": approval.size,
        },
      )}
    </ToolApprovalContext.Provider>
  );
});

const riskIcons: Record<ToolApprovalRisk, [LucideIcon, string]> = {
  low: [HandIcon, "text-muted-foreground"],
  medium: [
    TriangleAlertIcon,
    "text-[color-mix(in_oklab,--theme(--color-warning)_calc(65%_+_35%_*_var(--glow-dark,0)),--theme(--color-warning-foreground))]",
  ],
  high: [OctagonAlertIcon, "text-destructive"],
};
const settledIcons = { allowed: CheckIcon, denied: XIcon, expired: TimerOffIcon };

/** Its `id` is ours: the whole is named by it. */
export type ToolApprovalTitleProps = Omit<PartProps<"div">, "id">;

/**
 * What the assistant wants to do, in a few words. It names the whole. The risk stands below it. Make it
 * a heading with `render={<h3 />}` where that fits.
 */
export const ToolApprovalTitle = forwardRef<HTMLElement, ToolApprovalTitleProps>(
  function ToolApprovalTitle(props, ref) {
    const { id, labels, risk, reversible, status, waiting } = useContextOf("ToolApprovalTitle");
    const [Icon, tone] = waiting
      ? riskIcons[risk]
      : ([settledIcons[status as keyof typeof settledIcons], "text-muted-foreground"] as const);
    const title = usePart(
      "div",
      "tool-approval-title",
      cn("wrap-anywhere font-medium", !waiting && "text-muted-foreground"),
      props,
      ref,
      { id: `${id}title` },
    );
    return (
      <div data-slot="tool-approval-heading" className="flex items-start gap-2.5">
        <Icon
          aria-hidden="true"
          data-slot="tool-approval-icon"
          className={cn("mt-0.5 size-4 shrink-0", tone)}
        />
        <div data-slot="tool-approval-heading-text" className="min-w-0 flex-1">
          {title}
          {waiting && (
            <p
              id={`${id}risk`}
              data-slot="tool-approval-risk"
              className={cn(
                "text-xs/5",
                risk === "high" ? "font-medium text-destructive" : "text-muted-foreground",
              )}
            >
              {labels.risk(risk, reversible)}
            </p>
          )}
        </div>
      </div>
    );
  },
);

/** Text in which nothing is hidden. */
function PlainText({ children }: { children: string }) {
  return approvalTextParts(children).map((part, i) =>
    part.hidden ? (
      <mark
        // biome-ignore lint/suspicious/noArrayIndexKey: pieces of one text, in their order
        key={i}
        data-slot="tool-approval-hidden"
        className="mx-0.5 rounded-sm bg-warning px-1 font-sans text-[0.85em] text-warning-foreground forced-colors:border"
      >
        {part.text}
      </mark>
    ) : (
      part.text
    ),
  );
}

/** Whether the rows stand in a list of terms. */
const ListContext = createContext(false);

/** Its `id` is ours: the button of the receipt points to it. */
export type ToolApprovalDetailsProps = Omit<PartProps<"div">, "id">;

/**
 * What exactly will happen, open and in full: ToolApprovalDetail rows, a command as plain text, or
 * anything of your own, such as a diff. More than fits scrolls, and nothing is shortened.
 */
export const ToolApprovalDetails = forwardRef<HTMLElement, ToolApprovalDetailsProps>(
  function ToolApprovalDetails({ children, className, ...props }, ref) {
    const { id, labels, waiting, open } = useContextOf("ToolApprovalDetails");
    const parts = Children.toArray(children);
    const isText = parts.length > 0 && parts.every((part) => typeof part !== "object");
    // A list of terms may hold nothing but its rows.
    const isList = parts.every(
      (part) => isValidElement(part) && typeOf(part) === ToolApprovalDetail,
    );
    const List = isList ? "dl" : "div";
    return (
      <ScrollBox
        ref={ref}
        axis="y"
        label={labels.details}
        data-slot="tool-approval-details"
        id={`${id}details`}
        hidden={!waiting && !open}
        className={cn(
          "max-h-(--glowyx-tool-approval-list-height,--spacing(80)) rounded-md bg-muted px-3 py-2.5 text-foreground",
          !waiting && "mt-1.5",
          // There is more below: a shade, which goes at the end.
          "data-overflows:not-data-end:shadow-[inset_0_-0.75rem_0.5rem_-0.5rem_--theme(--color-foreground/15%)]",
          className,
        )}
        {...props}
      >
        {isText ? (
          <code
            data-slot="tool-approval-command"
            dir="ltr"
            className="block whitespace-pre-wrap font-mono text-[0.8125rem]/5 wrap-anywhere"
          >
            <PlainText>{parts.join("")}</PlainText>
          </code>
        ) : (
          <ListContext.Provider value={isList}>
            <List data-slot="tool-approval-list" className="flex flex-col gap-2">
              {children}
            </List>
          </ListContext.Provider>
        )}
      </ScrollBox>
    );
  },
);

const tag =
  "rounded-sm border border-input px-1 font-medium text-[0.6875rem]/4 text-foreground whitespace-nowrap";

export interface ToolApprovalDetailOwnProps {
  /** What it is: "To", "Subject", "Folder". */
  label: string;
  /** What will be used. In a text, characters that can't be seen are drawn as marks. */
  value: ReactNode;
  /** Marks it as different from what was asked before. Default `false`. */
  changed?: boolean | undefined;
  /** The key under which a correction comes back in `values`. */
  name?: string | undefined;
  /** Lets people correct the value before they allow it. Needs a `name`, and a text. Default `false`. */
  editable?: boolean | undefined;
  /** A field of several lines for that. Default `false`. */
  multiline?: boolean | undefined;
}

export type ToolApprovalDetailProps = Omit<PartProps<"div">, "children"> &
  ToolApprovalDetailOwnProps;

/** One thing the tool will use. */
export const ToolApprovalDetail = forwardRef<HTMLElement, ToolApprovalDetailProps>(
  function ToolApprovalDetail(
    { label, value, changed = false, name, editable = false, multiline = false, ...props },
    ref,
  ) {
    const approval = useContextOf("ToolApprovalDetail");
    const { labels, edits, setEdits, asked, touch, waiting, decision } = approval;
    const [Term, Value] = useContext(ListContext)
      ? (["dt", "dd"] as const)
      : (["div", "div"] as const);
    const id = useId();
    const text = typeof value === "string" || typeof value === "number" ? String(value) : undefined;
    const canEdit = editable && name !== undefined && text !== undefined;
    const edit = canEdit ? edits[name] : undefined;
    const isField = canEdit && waiting;
    const shown = isField ? (edit?.value ?? text) : (decision?.values[name ?? ""] ?? text);
    const isCorrected = isField
      ? edit !== undefined && edit.value !== text
      : shown !== undefined && name !== undefined && name in (decision?.values ?? {});

    // A field keeps its text where the page's text doesn't show it.
    const last = useRef(text);
    useEffect(() => {
      if (canEdit && last.current !== text) touch();
      last.current = text;
    }, [canEdit, text, touch]);

    // Only a field that is there can send a correction.
    useEffect(() => {
      const names = asked.current;
      if (!canEdit || name === undefined || text === undefined) return;
      names.set(name, text);
      return () => {
        names.delete(name);
      };
    }, [asked, canEdit, name, text]);

    const field = {
      ...own,
      id,
      value: shown ?? "",
      readOnly: decision !== null,
      dir: "auto",
      autoComplete: "off",
      "aria-describedby": `${id}notes`,
      onValueChange: (next: string) => {
        if (name === undefined || text === undefined) return;
        setEdits(({ [name]: last, ...others }) =>
          // Taken back, it is no correction, and a new value takes its place.
          next === text
            ? others
            : { ...others, [name]: { value: next, label, from: last?.from ?? text } },
        );
      },
    };
    const hasHidden = isField && approvalTextParts(shown ?? "").some((part) => part.hidden);
    const isLate = isCorrected && isField && edit?.from !== text;

    return usePart(
      "div",
      "tool-approval-detail",
      "grid min-w-0 gap-x-3 gap-y-0.5 @sm/approval:grid-cols-[6rem_minmax(0,1fr)]",
      {
        ...props,
        children: (
          <>
            <Term
              data-slot="tool-approval-label"
              className={cn(
                "wrap-anywhere text-muted-foreground text-xs/5",
                isField && "@sm/approval:pt-1.5",
              )}
            >
              {isField ? <label htmlFor={id}>{label}</label> : label}{" "}
              {changed && (
                <span data-slot="tool-approval-tag" className={cn(tag, "ms-1")}>
                  {labels.changed}
                </span>
              )}
            </Term>
            <Value
              data-slot="tool-approval-value"
              className="min-w-0 font-mono text-[0.8125rem]/5 wrap-anywhere"
            >
              {!isField ? (
                shown === undefined ? (
                  value
                ) : (
                  <bdi data-slot="tool-approval-text" className="whitespace-pre-wrap">
                    <PlainText>{shown}</PlainText>
                  </bdi>
                )
              ) : multiline ? (
                <Textarea autoGrow rows={3} {...field} />
              ) : (
                <Input size="sm" {...field} onKeyDown={holdEnter} />
              )}
              <span
                {...own}
                id={`${id}notes`}
                data-slot="tool-approval-notes"
                className="flex flex-col items-start gap-1 font-sans text-xs not-empty:mt-1"
              >
                {isCorrected && (
                  <span data-slot="tool-approval-tag" className={tag}>
                    {labels.corrected}
                  </span>
                )}
                {hasHidden && (
                  <span data-slot="tool-approval-note" className="font-mono">
                    <PlainText>{shown ?? ""}</PlainText>
                  </span>
                )}
                {isLate && (
                  <span data-slot="tool-approval-note" className="text-muted-foreground">
                    <PlainText>{labels.suggested(text ?? "")}</PlainText>
                  </span>
                )}
              </span>
            </Value>
          </>
        ),
      },
      ref,
    );
  },
);

const quiet = "text-muted-foreground text-xs/5";

export type ToolApprovalActionsProps = PartProps<"div">;

/** Deny and Allow, with what has to be typed or chosen first. Children stand before the buttons. */
export const ToolApprovalActions = forwardRef<HTMLElement, ToolApprovalActionsProps>(
  function ToolApprovalActions(props, ref) {
    const approval = useContextOf("ToolApprovalActions");
    // Its hooks begin anew with each request.
    return approval.waiting ? <Actions ref={ref} {...props} approval={approval} /> : null;
  },
);

const Actions = forwardRef<HTMLElement, ToolApprovalActionsProps & { approval: Approval }>(
  function Actions({ approval, children, ...props }, ref: ForwardedRef<HTMLElement>) {
    const { id, labels, risk, size, decision, decide, isLocked, denying, setDenying } = approval;
    const { offered, scope, setChosen, confirmText, denyWithReason, remaining, onExtend } =
      approval;
    const { error, typed, setTyped, isMissing, setMissing } = approval;
    const [reason, setReason] = useState("");
    const rests = isLocked || decision !== null;
    const isPending = (kind: Decision["kind"]) => decision?.kind === kind && decision.pending;
    const asksWord = confirmText !== undefined && confirmText !== "" && !denying;
    const describedBy = scope?.description && !denying ? `${id}scope` : undefined;

    // A button that rests keeps the focus. All are as wide as the widest needs, or fill a narrow line.
    const button = {
      size,
      disabled: rests,
      focusableWhenDisabled: true,
      className: "min-w-24 grow whitespace-normal @sm/approval:grow-0",
    };
    const allow = {
      variant: risk === "high" ? ("destructive" as const) : ("default" as const),
      loading: isPending("allow"),
    };
    const sendDeny = () => decide("deny", reason.trim() || undefined);
    const goBack = () => {
      setDenying(false);
      setReason("");
    };

    return usePart(
      "div",
      "tool-approval-actions",
      "flex min-w-0 flex-col gap-3",
      {
        ...props,
        children: (
          <>
            {asksWord && (
              <div data-slot="tool-approval-field" className="flex flex-col gap-1.5">
                <label htmlFor={`${id}confirm`} data-slot="tool-approval-field-label">
                  {labels.confirm(
                    <code
                      data-slot="tool-approval-word"
                      className="rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.9em] text-foreground wrap-anywhere"
                    >
                      <PlainText>{confirmText}</PlainText>
                    </code>,
                  )}
                </label>
                <Input
                  id={`${id}confirm`}
                  data-tool-approval-confirm=""
                  size={size}
                  value={typed}
                  readOnly={decision !== null}
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  aria-invalid={isMissing || undefined}
                  aria-describedby={isMissing ? `${id}missing` : undefined}
                  onValueChange={(next) => {
                    setTyped(next);
                    setMissing(false);
                  }}
                  onKeyDown={holdEnter}
                />
                {isMissing && (
                  <p
                    id={`${id}missing`}
                    data-slot="tool-approval-missing"
                    className="text-destructive text-xs/5"
                  >
                    {labels.confirmMissing(confirmText)}
                  </p>
                )}
              </div>
            )}
            {denying && (
              <div data-slot="tool-approval-field" className="flex flex-col gap-1.5">
                <label htmlFor={`${id}reason`} data-slot="tool-approval-field-label">
                  {labels.reason}
                </label>
                <Textarea
                  id={`${id}reason`}
                  data-tool-approval-reason=""
                  autoGrow
                  rows={2}
                  className="min-h-16"
                  value={reason}
                  readOnly={decision !== null}
                  onValueChange={setReason}
                  onKeyDown={(event: KeyboardEvent) => {
                    if (event.key !== "Escape" || event.nativeEvent.isComposing || decision) return;
                    // It takes back this step, and doesn't close a dialog around it.
                    event.preventDefault();
                    event.stopPropagation();
                    goBack();
                  }}
                />
              </div>
            )}
            {error && (
              <p
                role="alert"
                data-slot="tool-approval-error"
                className="text-destructive text-xs/5 wrap-anywhere"
              >
                {error}
              </p>
            )}
            <div
              data-slot="tool-approval-row"
              className="flex min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-2.5"
            >
              <div
                data-slot="tool-approval-aside"
                className={cn(
                  quiet,
                  "me-auto flex min-w-0 basis-40 grow flex-col items-start empty:hidden",
                )}
              >
                {isLocked && <span data-slot="tool-approval-updated">{labels.updated}</span>}
                {describedBy && !isLocked && (
                  <span id={describedBy} data-slot="tool-approval-scope">
                    {scope?.description}
                  </span>
                )}
                {remaining !== null && (
                  <span
                    data-slot="tool-approval-time"
                    className="flex flex-wrap items-center gap-x-2 tabular-nums"
                  >
                    {labels.timeLeft(Math.ceil(remaining / 1000))}
                    {onExtend && (
                      <Button
                        variant="link"
                        size="sm"
                        className="h-6 px-0 text-xs"
                        onClick={onExtend}
                      >
                        {labels.moreTime}
                      </Button>
                    )}
                  </span>
                )}
                {children}
              </div>
              <div
                data-slot="tool-approval-buttons"
                className="flex max-w-full grow flex-wrap justify-end gap-2 @sm/approval:grow-0"
              >
                {denying ? (
                  <>
                    <Button key="back" {...button} variant="outline" onClick={goBack}>
                      {labels.back}
                    </Button>
                    <Button key="send" {...button} loading={isPending("deny")} onClick={sendDeny}>
                      {labels.deny}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      key="deny"
                      data-tool-approval-deny=""
                      {...button}
                      variant="outline"
                      loading={isPending("deny")}
                      onClick={() => (denyWithReason ? setDenying(true) : decide("deny"))}
                    >
                      {labels.deny}
                    </Button>
                    {offered.length > 1 ? (
                      <SplitButton
                        {...allow}
                        size={size}
                        className="min-w-0 grow @sm/approval:grow-0"
                        items={Object.fromEntries(
                          offered.map(({ value, label }) => [value, label]),
                        )}
                        value={scope?.value}
                        onValueChange={setChosen}
                      >
                        <SplitButtonAction
                          {...button}
                          className="grow"
                          aria-describedby={describedBy}
                          onClick={() => decide("allow")}
                        />
                        <SplitButtonMenu label={labels.scopes}>
                          {offered.map(({ value, label, description }) => (
                            <MenuRadioItem key={value} value={value} closeOnClick>
                              <span data-slot="tool-approval-choice" className="flex flex-col">
                                {label}
                                {description && (
                                  <span
                                    data-slot="tool-approval-choice-text"
                                    className="max-w-64 text-muted-foreground text-xs"
                                  >
                                    {description}
                                  </span>
                                )}
                              </span>
                            </MenuRadioItem>
                          ))}
                        </SplitButtonMenu>
                      </SplitButton>
                    ) : (
                      <Button
                        key="allow"
                        {...button}
                        {...allow}
                        aria-describedby={describedBy}
                        onClick={() => decide("allow")}
                      >
                        {scope?.label ?? labels.allow}
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>
          </>
        ),
      },
      ref,
    );
  },
);

export interface ToolApprovalReceiptOwnProps {
  /** Who decided. Default you, for an answer given here, else nobody is named. */
  by?: string | undefined;
  /** When. Default the time of an answer given here. */
  at?: InstantLike | undefined;
  /** The labels of the rows that were corrected, for a receipt from your records. */
  corrected?: readonly string[] | undefined;
  /** Goes on after who and when. Default the chosen scope, unless it is the narrowest, or the reason. */
  children?: ReactNode | undefined;
}

export type ToolApprovalReceiptProps = Omit<PartProps<"div">, "children"> &
  ToolApprovalReceiptOwnProps;

/** The line that stays: who decided what, and when. It draws nothing until then. */
export const ToolApprovalReceipt = forwardRef<HTMLElement, ToolApprovalReceiptProps>(
  function ToolApprovalReceipt(props, ref) {
    const approval = useContextOf("ToolApprovalReceipt");
    const { root, status, waiting, announce, labels, decision, readTitle } = approval;
    const by = props.by ?? (decision ? labels.you : undefined);

    // Read when the focus comes to it, else said.
    const say = useStableCallback(() => {
      const element = root.current;
      if (status === "waiting" || element?.contains(element.ownerDocument.activeElement)) return;
      announce(`${labels.settled(status, by)}. ${readTitle()}`);
    });
    const wasWaiting = useRef(waiting);
    useEffect(() => {
      if (wasWaiting.current && !waiting) say();
      wasWaiting.current = waiting;
    }, [waiting, say]);

    return waiting ? null : <Receipt ref={ref} {...props} by={by} approval={approval} />;
  },
);

const Receipt = forwardRef<HTMLElement, ToolApprovalReceiptProps & { approval: Approval }>(
  function Receipt({ approval, by, at, corrected, children, ...props }, ref) {
    const { root, id, status, labels, risk, reversible, decision } = approval;
    const { offered, open, setOpen, onAskAgain } = approval;
    const [hasDetails, setHasDetails] = useState(true);
    // Not a layout effect: those of a part run before the root is there.
    useEffect(() => {
      // eslint-disable-next-line -- only the page knows which parts stand in the root
      setHasDetails(!!root.current?.querySelector("[data-slot=tool-approval-details]"));
    }, [root]);

    const when = at ?? decision?.at;
    const scope = offered.find(({ value }, i) => i > 0 && value === decision?.scope);
    const rows = corrected ?? decision?.corrected ?? [];
    const facts = [
      status !== "waiting" && labels.settled(status, by),
      when !== undefined && <RelativeTime key="when" value={when} />,
      risk !== "low" && labels.risk(risk, reversible),
      children ?? scope?.description ?? scope?.label ?? decision?.reason,
      rows.length > 0 && labels.corrections(rows),
    ].filter((fact) => fact !== false && fact !== undefined && fact !== null);

    return usePart(
      "div",
      "tool-approval-receipt",
      cn(
        quiet,
        "flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-sm ps-6.5",
        "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      ),
      {
        ...props,
        children: (
          <>
            <p data-slot="tool-approval-facts" className="min-w-0 flex-1 basis-40 wrap-anywhere">
              {facts.map((fact, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: a sentence, in its order
                <span key={i} data-slot="tool-approval-fact">
                  {i > 0 && " · "}
                  {fact}
                </span>
              ))}
            </p>
            <span data-slot="tool-approval-links" className="flex flex-wrap items-center gap-x-3">
              {status === "expired" && onAskAgain && (
                <Button variant="link" size="sm" className="h-6 px-0 text-xs" onClick={onAskAgain}>
                  {labels.askAgain}
                </Button>
              )}
              {hasDetails && (
                <Button
                  variant="link"
                  size="sm"
                  className="h-6 gap-1 px-0 text-muted-foreground text-xs"
                  aria-expanded={open}
                  aria-controls={`${id}details`}
                  onClick={() => setOpen(!open)}
                >
                  {open ? labels.hideDetails : labels.showDetails}
                  <ChevronDownIcon
                    aria-hidden="true"
                    data-slot="tool-approval-arrow"
                    className={cn(
                      "size-3.5 transition-transform duration-150 motion-reduce:transition-none",
                      open && "rotate-180",
                    )}
                  />
                </Button>
              )}
            </span>
          </>
        ),
      },
      ref,
      { tabIndex: -1, "data-tool-approval-receipt": "" },
    );
  },
);
