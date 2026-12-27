/**
 * What ApprovalChain and ApprovalActions share: the steps, their words, where each one is and the days.
 */
import type { InstantLike } from "./time-zone.js";

/** Where one person stands on a step. */
export type ApprovalPersonState = "waiting" | "yes" | "no" | "back" | "away";

export interface ApprovalPerson {
  id: string;
  name: string;
  /** A picture of them. */
  src?: string | undefined;
  /** What they are, such as "Controller". */
  role?: string | undefined;
  state: ApprovalPersonState;
  /** When they decided. */
  at?: InstantLike | undefined;
  /** What they wrote, such as why they refused. */
  note?: string | undefined;
  /** Who decides in their place while they are away. */
  standIn?: string | undefined;
}

export interface ApprovalStep {
  id: string;
  title?: string | undefined;
  /** How many of its people have to say yes. */
  need: "all" | "one" | number;
  /** The day until when, such as `"2026-05-04"`. */
  due?: string | undefined;
  people: readonly ApprovalPerson[];
}

/** Where a step is. `open`: its turn. `later`: before its turn. `skipped`: it won't happen. */
export type ApprovalStepStatus = "done" | "open" | "later" | "refused" | "back" | "skipped";

/** The words of an ApprovalChain. */
export interface ApprovalChainLabels {
  /** The name of the list. Default "Approval steps". */
  list: string;
  /** Default "Step 2". */
  step: (step: number) => string;
  /** Default "one of 3", "2 of 3", "all of 3" or "one person". */
  need: (need: ApprovalStep["need"], people: number) => string;
  /** Default "done", "waiting", "not started yet", "refused", "sent back" and "not needed". */
  status: (status: ApprovalStepStatus) => string;
  /** Default "since 2 May". */
  since: (date: string) => string;
  /** Default "due 4 May". */
  due: (date: string) => string;
  /** Default "overdue". */
  overdue: string;
  /** Default "Nobody is set for this step". */
  nobody: string;
  /** Default "Everyone in this step is away". */
  allAway: string;
  /** Default "waiting", "approved", "refused", "sent back" and "away". */
  person: (state: ApprovalPersonState) => string;
  /** Default "Ben stands in". */
  standIn: (name: string) => string;
  /** The button. Default "Remind". */
  remind: string;
  /** Its name. Default "Remind Ben and Cleo". */
  remindWho: (names: string) => string;
  /** Said and written once it is done. Default "Reminded Ben and Cleo". */
  reminded: (names: string) => string;
  /** What the decision is about. Default "step 2, Finance". */
  subject: (step: number, title: string | undefined) => string;
  /** Default "That didn’t work. Try again." */
  failed: string;
}

export const approvalChainLabels: ApprovalChainLabels = {
  list: "Approval steps",
  step: (step) => `Step ${step}`,
  need: (need, people) =>
    people === 1
      ? "one person"
      : need === "all"
        ? `all of ${people}`
        : need === "one"
          ? `one of ${people}`
          : `${need} of ${people}`,
  status: (status) =>
    ({
      done: "done",
      open: "waiting",
      later: "not started yet",
      refused: "refused",
      back: "sent back",
      skipped: "not needed",
    })[status],
  since: (date) => `since ${date}`,
  due: (date) => `due ${date}`,
  overdue: "overdue",
  nobody: "Nobody is set for this step",
  allAway: "Everyone in this step is away",
  person: (state) =>
    ({
      waiting: "waiting",
      yes: "approved",
      no: "refused",
      back: "sent back",
      away: "away",
    })[state],
  standIn: (name) => `${name} stands in`,
  remind: "Remind",
  remindWho: (names) => `Remind ${names}`,
  reminded: (names) => `Reminded ${names}`,
  subject: (step, title) => (title ? `step ${step}, ${title}` : `step ${step}`),
  failed: "That didn’t work. Try again.",
};

/** The look of a step's mark. */
export const markTones: Record<ApprovalStepStatus, string> = {
  done: "border-success bg-success text-success-foreground",
  open: "border-primary text-primary [&>svg]:rtl:-scale-x-100",
  later: "border-input border-dashed text-muted-foreground",
  refused: "border-destructive bg-destructive text-destructive-foreground",
  back: "border-warning bg-warning text-warning-foreground [&>svg]:rtl:-scale-x-100",
  skipped: "border-input border-dashed text-muted-foreground",
};

/** How many yes a step needs. */
function required({ need, people }: ApprovalStep) {
  return need === "all" ? people.length : need === "one" ? 1 : Math.min(need, people.length);
}

/** Where each step is, and which one has its turn: `-1` once none has. */
export function readSteps(steps: readonly ApprovalStep[]) {
  let open = -1;
  let isStopped = false;
  const statuses = steps.map((step, i): ApprovalStepStatus => {
    if (isStopped) return "skipped";
    if (step.people.some((person) => person.state === "no")) {
      isStopped = true;
      return "refused";
    }
    if (step.people.some((person) => person.state === "back")) {
      isStopped = true;
      return "back";
    }
    const yes = step.people.filter((person) => person.state === "yes").length;
    if (step.people.length > 0 && yes >= required(step)) return "done";
    if (open >= 0) return "later";
    open = i;
    return "open";
  });
  return { statuses, open };
}

/** The open step, if it waits for `self`. */
export function turnOf(steps: readonly ApprovalStep[], self: string | undefined) {
  const { open, statuses } = readSteps(steps);
  const step = steps[open];
  // A refusal before an open step ends the chain, so that no step is open then.
  if (!step || statuses.some((status) => status === "refused" || status === "back")) return null;
  const waits = step.people.some((person) => person.id === self && person.state === "waiting");
  return waits ? { step, number: open + 1 } : null;
}

/** Where the whole chain is, for `data-state`. */
export function stateOf(steps: readonly ApprovalStep[], self: string | undefined) {
  const { statuses, open } = readSteps(steps);
  if (statuses.includes("refused")) return "refused";
  if (statuses.includes("back")) return "back";
  if (steps.length > 0 && open < 0) return "done";
  if (turnOf(steps, self)) return "mine";
  const isNew = steps.every(({ people }) => people.every((person) => person.state === "waiting"));
  return isNew ? "waiting" : "running";
}

/** Whether nobody can decide on a step: none is set, or all are away and nobody stands in. */
export const isAway = ({ people }: ApprovalStep) =>
  people.every((person) => person.state === "away" && !person.standIn);

/** The day of a date or a moment, in words. A day without a time is the same everywhere. */
export function dayOf(
  value: string | number | Date,
  locale: Intl.LocalesArgument,
  timeZone: string,
) {
  const plain = typeof value === "string" && /^\d{4}-\d\d-\d\d$/.test(value);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    timeZone: plain ? "UTC" : timeZone,
  }).format(date);
}

/** Today in a time zone, as `"2026-05-04"`. */
export function today(now: number, timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone,
  }).format(now);
}

/** What is said of a step after its number and title: its need, where it is, and until when. */
export function factsOf(
  steps: readonly ApprovalStep[],
  at: number,
  status: ApprovalStepStatus,
  words: ApprovalChainLabels,
  day: (value: string | number) => string,
) {
  const step = steps[at] as ApprovalStep;
  // It waits since the last one before it has decided.
  const stamps = steps
    .slice(0, at)
    .flatMap((each) => each.people.map((person) => new Date(person.at ?? Number.NaN).getTime()))
    .filter((stamp) => !Number.isNaN(stamp));
  const since = stamps.length > 0 ? Math.max(...stamps) : null;
  return [
    step.people.length > 0 ? words.need(step.need, step.people.length) : null,
    status === "open" && since !== null
      ? `${words.status(status)} ${words.since(day(since))}`
      : words.status(status),
    step.due && (status === "open" || status === "later") ? words.due(day(step.due)) : null,
  ]
    .filter(Boolean)
    .join(", ");
}
