"use client";

import { cn } from "cn";
import {
  CheckIcon,
  ChevronRightIcon,
  CircleIcon,
  TriangleAlertIcon,
  TrophyIcon,
  XIcon,
} from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { safeUrl } from "../../lib/safe-url.js";
import { epochOf, type InstantLike } from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { Input } from "./input.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu.js";

export interface StagePathNeed {
  id: string;
  label: string;
  done: boolean;
  /** Where it can be done. */
  href?: string | undefined;
}

export interface StagePathStage {
  id: string;
  label: string;
  /** What has to be done in this stage before the next. */
  needs?: readonly StagePathNeed[] | undefined;
  /** After how many days in it it counts as long. */
  usualDays?: number | undefined;
}

export interface StagePathEnd {
  id: string;
  label: string;
  kind: "won" | "lost";
}

export interface StagePathEnded {
  id: string;
  at?: InstantLike | undefined;
  reason?: string | undefined;
}

export interface StagePathMove {
  from: string;
  /** The reason of a lost one. */
  note: string | undefined;
}

export interface StagePathLabels {
  /** The name of the list. Default "Stages". */
  stages: string;
  moveTo: (name: string) => string;
  /** Before the name of a stage that lies behind, for a screen reader. Default "Passed". */
  passed: string;
  /** For the one it is in. Default "Current stage". */
  current: string;
  /** The heading of what is missing: "Before Offer". */
  before: (name: string) => string;
  /** Default "Done". */
  done: string;
  /** Default "Missing". */
  missing: string;
  /** Default "Do it". */
  open: (name: string) => string;
  allDone: string;
  /** On the button that moves. Default "Move". */
  move: string;
  cancel: string;
  /** Why a later stage can't be taken: "Move to Offer first". */
  skip: (next: string) => string;
  moved: (name: string) => string;
  endAs: (name: string) => string;
  ended: (name: string) => string;
  reason: string;
  reasonNeeded: string;
  /** "3 days in this stage". */
  inStage: (days: number, written: string) => string;
  /** "21 days, usually 7". */
  tooLong: (days: number, written: string, usual: string) => string;
  /** The button of all stages where there is little room: "10 stages". */
  all: (count: number, written: string) => string;
  moveFailed: (name: string) => string;
  /** When no reason came with the refusal. */
  noReason: string;
}

const english: StagePathLabels = {
  stages: "Stages",
  moveTo: (name) => `Move to ${name}`,
  passed: "Passed",
  current: "Current stage",
  before: (name) => `Before ${name}`,
  done: "Done",
  missing: "Missing",
  open: (name) => `Open: ${name}`,
  allDone: "Everything is done.",
  move: "Move",
  cancel: "Cancel",
  skip: (next) => `Move to ${next} first`,
  moved: (name) => `Moved to ${name}`,
  endAs: (name) => `End as ${name}`,
  ended: (name) => `Ended as ${name}`,
  reason: "Reason",
  reasonNeeded: "Say why first.",
  inStage: (days, written) => `${written} ${days === 1 ? "day" : "days"} in this stage`,
  tooLong: (days, written, usual) => `${written} ${days === 1 ? "day" : "days"}, usually ${usual}`,
  all: (count, written) => `${written} ${count === 1 ? "stage" : "stages"}`,
  moveFailed: (name) => `Could not move to ${name}.`,
  noReason: "",
};

export interface StagePathOwnProps {
  /** The stages, in their order. */
  stages: readonly StagePathStage[];
  /** The id of the stage it is in. */
  value?: string | undefined;
  /** The stage it starts in. Default: the first. */
  defaultValue?: string | undefined;
  /** Called once a move is done. */
  onValueChange?: ((value: string, details: StagePathMove) => void) | undefined;
  /** Since when it is in this stage. */
  since?: InstantLike | undefined;
  /** The ways it can end. Default: none. */
  ends?: readonly StagePathEnd[] | undefined;
  /** How it has ended. Nothing moves then. */
  ended?: StagePathEnded | undefined;
  /** Moves it, or ends it when `to` is the id of an end. A promise keeps it busy. */
  onMove?: ((to: string, details: StagePathMove) => unknown) | undefined;
  /** Whether it can go back. Default true. */
  allowBack?: boolean | undefined;
  /** Whether a stage can be left out. Default false. */
  allowSkip?: boolean | undefined;
  /** The reasons to choose from for a lost one. Default: a field to write in. */
  reasons?: readonly string[] | undefined;
  /** Which record this is. Another one, and what was open or waiting is forgotten. */
  resetKey?: string | number | undefined;
  /** Default "md". */
  size?: "sm" | "md" | undefined;
  /** Shows the path without buttons. Default false. */
  readOnly?: boolean | undefined;
  /** For numbers and dates. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** What the days are counted to. Default: the clock. */
  now?: InstantLike | undefined;
  /** The words. Default: English. */
  labels?: Partial<StagePathLabels> | undefined;
}

export type StagePathProps = StagePathOwnProps &
  Omit<PartProps<"div">, keyof StagePathOwnProps | "children">;

/** What is asked before it moves or ends. */
interface Asking {
  to: string;
  /** The stage it was asked in. Another one, and the question is gone. */
  from: string;
}

const DAY = 86_400_000;
const ring =
  "rounded-md focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

const timeOf = (at: InstantLike | undefined) => {
  if (at === undefined) return undefined;
  try {
    return epochOf(at);
  } catch {
    return undefined;
  }
};

/** The stages of a sale or a case in one row, and what is needed before the next. */
export const StagePath = forwardRef<HTMLElement, StagePathProps>(function StagePath(
  {
    stages,
    value,
    defaultValue,
    onValueChange,
    since,
    ends = [],
    ended: givenEnded,
    onMove,
    allowBack = true,
    allowSkip = false,
    reasons,
    resetKey,
    size = "md",
    readOnly = false,
    locale: ownLocale,
    now: ownNow,
    labels: words,
    ...props
  },
  ref,
) {
  const labels = { ...english, ...words };
  const {
    locale,
    timeZone,
    now: settingsNow,
  } = useDateSettings({
    locale: ownLocale,
    now: ownNow,
  });
  const [own, setOwn] = useState(defaultValue ?? stages[0]?.id ?? "");
  const [ownEnded, setOwnEnded] = useState<StagePathEnded>();
  const current = value ?? own;
  const ended = givenEnded ?? ownEnded;
  const [asking, setAsking] = useState<Asking | null>(null);
  const [note, setNote] = useState("");
  const [lacking, setLacking] = useState(false);
  /** A sentence under the path: why a press did nothing, or what was refused. */
  const [told, setTold] = useState<{ text: string; from: string; n: number } | null>(null);
  const [heading, setHeading] = useState<{ to: string; from: string } | null>(null);
  const root = useRef<HTMLElement>(null);
  const here = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const times = useRef(0);
  const id = useId();
  const { announce, region } = useAnnounce();

  const say = (text: string) => {
    times.current += 1;
    setTold({ text, from: current, n: times.current });
    announce(text);
  };

  const [key, setKey] = useState(resetKey);
  if (key !== resetKey) {
    setKey(resetKey);
    setOwn(defaultValue ?? stages[0]?.id ?? "");
    setOwnEnded(undefined);
    setAsking(null);
    setTold(null);
    setHeading(null);
  }
  // Somebody else has moved it or ended it: the question was about what was.
  if (asking && (asking.from !== current || ended)) setAsking(null);
  if (told && told.from !== current) setTold(null);

  const index = stages.findIndex((stage) => stage.id === current);
  const nameOf = (to: string) =>
    stages.find((stage) => stage.id === to)?.label ??
    ends.find((end) => end.id === to)?.label ??
    to;
  const isEnd = (to: string) => ends.some((end) => end.id === to);

  const move = useAsyncAction(
    async (_context, to: string, from: string, text: string | undefined) =>
      onMove?.(to, { from, note: text }),
    {
      onSuccess: (_, to, from, text) => {
        setHeading(null);
        // Where the app holds the stage it says how it ended, too.
        if (!isEnd(to)) setOwn(to);
        else if (value === undefined) setOwnEnded({ id: to, reason: text });
        onValueChange?.(to, { from, note: text });
      },
      onError: (error, to) => {
        setHeading(null);
        const reason = error instanceof Error ? error.message : String(error ?? "");
        say([labels.moveFailed(nameOf(to)), reason || labels.noReason].filter(Boolean).join(" "));
      },
    },
  );
  const cancel = move.cancel;
  // biome-ignore lint/correctness/useExhaustiveDependencies: it ends what was asked for this key
  useEffect(() => cancel, [cancel, resetKey]);

  const go = (to: string, text?: string) => {
    if (move.pending) return;
    setAsking(null);
    setTold(null);
    if (!isEnd(to)) setHeading({ to, from: current });
    void move.run(to, current, text);
  };

  // Said once it has happened, whoever did it, and only for this record.
  const before = useRef({ current, ended: ended?.id, resetKey });
  useEffect(() => {
    const last = before.current;
    before.current = { current, ended: ended?.id, resetKey };
    if (last.resetKey !== resetKey) return;
    if (ended && last.ended !== ended.id) announce(labels.ended(nameOf(ended.id)));
    else if (last.current !== current) announce(labels.moved(nameOf(current)));
  });

  // Every draw: a button may have become the stage it is in.
  useFocusHandover(root, {}, () => here.current);

  // While it is on its way, the new stage is shown as the one it is in.
  const shown = move.pending && heading?.from === current ? heading.to : current;
  const shownIndex = stages.findIndex((stage) => stage.id === shown);
  // With a stage of the app's own and no handler, a press would move nothing.
  const acts = !readOnly && !ended && (onMove !== undefined || value === undefined);

  /** Everything that has to be done on the way from here to there. */
  const needsUpTo = (target: number) =>
    stages.slice(Math.max(index, 0), target).flatMap((stage) => stage.needs ?? []);

  const press = (to: number, event: { detail: number; currentTarget: EventTarget }) => {
    // The second half of a double press lands on what has moved under the pointer.
    if (event.detail > 1 || move.pending) return;
    const stage = stages[to];
    if (!stage) return;
    opener.current = event.currentTarget as HTMLElement;
    if (to > index + 1 && !allowSkip) {
      setAsking(null);
      say(labels.skip(stages[index + 1]?.label ?? stage.label));
      return;
    }
    if (to > index && needsUpTo(to).some((need) => !need.done)) {
      setTold(null);
      setNote("");
      setAsking({ to: stage.id, from: current });
      return;
    }
    go(stage.id);
  };
  const reachable = (to: number) => to !== index && (to > index || allowBack);

  const close = () => {
    setAsking(null);
    opener.current?.focus();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && asking) {
      event.stopPropagation();
      close();
    }
  };

  // The question takes the focus, so that what is asked is read.
  const panel = useRef<HTMLFieldSetElement>(null);
  const question = asking?.to;
  useEffect(() => {
    if (question) panel.current?.focus();
  }, [question]);

  const clock = useNow({ every: "hour", now: ownNow ?? settingsNow });
  const start = timeOf(since);
  const days =
    start === undefined || clock === null || ended || shown !== current
      ? undefined
      : Math.max(0, Math.floor((clock - start) / DAY));
  const numbers = new Intl.NumberFormat(locale);
  const usual = stages[index]?.usualDays;
  const long = days !== undefined && usual !== undefined && days > usual;
  const endedAt = timeOf(ended?.at);
  const end = ends.find((one) => one.id === ended?.id);

  const askingEnd = asking ? ends.find((one) => one.id === asking.to) : undefined;
  const askingStage = asking ? stages.findIndex((stage) => stage.id === asking.to) : -1;
  const needs = askingStage >= 0 ? needsUpTo(askingStage) : [];
  const ready = needs.every((need) => need.done);
  const many = stages.length > 3;
  const small = size === "sm";

  const confirmEnd = () => {
    if (askingEnd?.kind !== "lost") return go(askingEnd?.id ?? "");
    const text = note.trim();
    if (!text || (reasons && !reasons.includes(text))) {
      setLacking(true);
      announce(labels.reasonNeeded);
      return;
    }
    go(askingEnd.id, text);
  };

  return usePart(
    "div",
    "stage-path",
    cn("@container flex w-full min-w-0 flex-col gap-2", small ? "text-xs" : "text-sm"),
    {
      ...props,
      children: (
        <>
          <ol
            data-slot="stage-path-list"
            aria-label={labels.stages}
            className="flex min-w-0 flex-wrap items-center gap-1"
          >
            {stages.map((stage, at) => {
              const isHere = stage.id === shown && !ended;
              const passed = at < shownIndex || (ended !== undefined && at <= shownIndex);
              const button = acts && !isHere && reachable(at);
              const chip = cn(
                "inline-flex min-w-0 items-center gap-1.5 border px-2 py-1 text-start wrap-anywhere",
                small ? "min-h-6" : "min-h-8",
                isHere ? "border-2 border-primary bg-primary/10 font-semibold" : "border-border",
              );
              const content = (
                <>
                  {passed ? (
                    <CheckIcon
                      data-slot="stage-path-icon"
                      aria-hidden="true"
                      className="size-3.5 shrink-0"
                    />
                  ) : (
                    <CircleIcon
                      data-slot="stage-path-icon"
                      aria-hidden="true"
                      className={cn("size-3 shrink-0", isHere && "fill-current")}
                    />
                  )}
                  <span data-slot="stage-path-text" className="min-w-0">
                    <bdi>{stage.label}</bdi>
                  </span>
                </>
              );
              return (
                <li
                  key={stage.id}
                  data-slot="stage-path-stage"
                  data-state={isHere ? "current" : passed ? "passed" : "ahead"}
                  className={cn(
                    "flex min-w-0 items-center gap-1",
                    // With little room: the one it is in, and its neighbours.
                    many && Math.abs(at - Math.max(shownIndex, 0)) > 1 && "@max-xl:hidden",
                  )}
                >
                  {at > 0 && (
                    <ChevronRightIcon
                      data-slot="stage-path-icon"
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-muted-foreground rtl:-scale-x-100"
                    />
                  )}
                  {button ? (
                    <button
                      data-slot="stage-path-button"
                      type="button"
                      className={cn(chip, ring, "hover:bg-muted", move.pending && "opacity-70")}
                      aria-label={labels.moveTo(stage.label)}
                      aria-disabled={move.pending || undefined}
                      onClick={(event: MouseEvent<HTMLButtonElement>) => press(at, event)}
                    >
                      {content}
                    </button>
                  ) : (
                    <span
                      data-slot="stage-path-text"
                      ref={isHere ? here : undefined}
                      tabIndex={isHere ? -1 : undefined}
                      aria-current={isHere ? "step" : undefined}
                      aria-busy={(isHere && move.pending) || undefined}
                      className={cn(chip, ring)}
                    >
                      {(passed || isHere) && (
                        <span data-slot="stage-path-text" className="sr-only">
                          {isHere ? labels.current : labels.passed}:{" "}
                        </span>
                      )}
                      {content}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>

          {many && (
            <div data-slot="stage-path-all" className="@xl:hidden">
              <Menu>
                <MenuTrigger
                  render={
                    <Button variant="outline" size="sm">
                      {labels.all(stages.length, numbers.format(stages.length))}
                    </Button>
                  }
                />
                <MenuContent>
                  {stages.map((stage, at) => (
                    <MenuItem
                      key={stage.id}
                      disabled={!acts || stage.id === shown || !reachable(at) || move.pending}
                      onClick={(event) =>
                        press(at, { detail: event.detail, currentTarget: here.current as Element })
                      }
                    >
                      {stage.id === shown && <CheckIcon aria-hidden="true" />}
                      <bdi>{stage.label}</bdi>
                    </MenuItem>
                  ))}
                </MenuContent>
              </Menu>
            </div>
          )}

          {ended && (
            <p
              ref={here as RefObject<HTMLParagraphElement | null>}
              tabIndex={-1}
              data-slot="stage-path-ended"
              data-kind={end?.kind}
              className={cn(
                "flex min-w-0 flex-wrap items-center gap-2 border-2 px-3 py-2 font-medium wrap-anywhere",
                ring,
                end?.kind === "lost" ? "border-destructive" : "border-success",
              )}
            >
              {end?.kind === "lost" ? (
                <XIcon data-slot="stage-path-icon" aria-hidden="true" className="size-4 shrink-0" />
              ) : (
                <TrophyIcon
                  data-slot="stage-path-icon"
                  aria-hidden="true"
                  className="size-4 shrink-0"
                />
              )}
              <span>{labels.ended(end?.label ?? ended.id)}</span>
              {endedAt !== undefined && (
                <time
                  data-slot="stage-path-time"
                  dateTime={new Date(endedAt).toISOString()}
                  className="font-normal text-muted-foreground"
                  suppressHydrationWarning
                >
                  {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone }).format(
                    endedAt,
                  )}
                </time>
              )}
              {ended.reason && (
                <span data-slot="stage-path-text" className="font-normal">
                  <bdi>{ended.reason}</bdi>
                </span>
              )}
            </p>
          )}

          {days !== undefined && (
            <p
              data-slot="stage-path-since"
              data-long={long || undefined}
              className={cn(
                "flex items-center gap-1.5",
                long ? "font-medium" : "text-muted-foreground",
              )}
              suppressHydrationWarning
            >
              {long && (
                <TriangleAlertIcon
                  data-slot="stage-path-icon"
                  aria-hidden="true"
                  className="size-4 shrink-0"
                />
              )}
              <span suppressHydrationWarning>
                {long
                  ? labels.tooLong(days, numbers.format(days), numbers.format(usual))
                  : labels.inStage(days, numbers.format(days))}
              </span>
            </p>
          )}

          {told && (
            <p key={told.n} data-slot="stage-path-told" className="wrap-anywhere">
              {told.text}
            </p>
          )}

          {asking && askingStage >= 0 && (
            <fieldset
              ref={panel}
              tabIndex={-1}
              data-slot="stage-path-needs"
              onKeyDown={onKeyDown}
              className={cn(
                "flex min-w-0 flex-col items-start gap-2 border border-border p-3",
                ring,
              )}
            >
              <legend data-slot="stage-path-legend" className="px-1 font-medium">
                {labels.before(nameOf(asking.to))}
              </legend>
              <ul data-slot="stage-path-list" className="flex flex-col gap-1">
                {needs.map((need) => {
                  const address = safeUrl(need.href)?.href;
                  return (
                    <li
                      data-slot="stage-path-item"
                      key={need.id}
                      className="flex min-h-6 flex-wrap items-center gap-2"
                    >
                      {need.done ? (
                        <CheckIcon
                          data-slot="stage-path-icon"
                          aria-hidden="true"
                          className="size-4 shrink-0"
                        />
                      ) : (
                        <CircleIcon
                          data-slot="stage-path-icon"
                          aria-hidden="true"
                          className="size-3 shrink-0"
                        />
                      )}
                      <span data-slot="stage-path-text" className="min-w-0 wrap-anywhere">
                        <span data-slot="stage-path-text" className="sr-only">
                          {need.done ? labels.done : labels.missing}:{" "}
                        </span>
                        <bdi>{need.label}</bdi>
                      </span>
                      {address && !need.done && (
                        <a
                          data-slot="stage-path-link"
                          href={address}
                          aria-label={labels.open(need.label)}
                          className={cn("underline underline-offset-4", ring)}
                        >
                          {labels.open(need.label)}
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
              {ready && <p>{labels.allDone}</p>}
              <div data-slot="stage-path-line" className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  // Kept in the Tab order, so that it is read with what is missing above it.
                  disabled={!ready}
                  focusableWhenDisabled
                  onClick={(event) => event.detail < 2 && go(asking.to)}
                >
                  {labels.move}
                </Button>
                <Button size="sm" variant="ghost" onClick={close}>
                  {labels.cancel}
                </Button>
              </div>
            </fieldset>
          )}

          {asking && askingEnd && (
            <fieldset
              ref={panel}
              tabIndex={-1}
              data-slot="stage-path-end"
              onKeyDown={onKeyDown}
              className={cn(
                "flex min-w-0 flex-col items-start gap-2 border border-border p-3",
                ring,
              )}
            >
              <legend data-slot="stage-path-legend" className="px-1 font-medium">
                {labels.endAs(askingEnd.label)}
              </legend>
              {askingEnd.kind === "lost" &&
                (reasons ? (
                  <div
                    data-slot="stage-path-line"
                    role="radiogroup"
                    aria-label={labels.reason}
                    className="flex flex-col"
                  >
                    {reasons.map((reason) => (
                      <label
                        data-slot="stage-path-choice"
                        key={reason}
                        className="flex min-h-6 items-center gap-2"
                      >
                        <input
                          type="radio"
                          name={`${id}-reason`}
                          checked={note === reason}
                          onChange={() => {
                            setNote(reason);
                            setLacking(false);
                          }}
                        />
                        <bdi>{reason}</bdi>
                      </label>
                    ))}
                  </div>
                ) : (
                  <Input
                    size="sm"
                    aria-label={labels.reason}
                    placeholder={labels.reason}
                    aria-invalid={lacking || undefined}
                    value={note}
                    onChange={(event) => {
                      setNote(event.target.value);
                      setLacking(false);
                    }}
                  />
                ))}
              {lacking && <p>{labels.reasonNeeded}</p>}
              <div data-slot="stage-path-line" className="flex flex-wrap gap-2">
                <Button size="sm" onClick={(event) => event.detail < 2 && confirmEnd()}>
                  {labels.endAs(askingEnd.label)}
                </Button>
                <Button size="sm" variant="ghost" onClick={close}>
                  {labels.cancel}
                </Button>
              </div>
            </fieldset>
          )}

          {acts && ends.length > 0 && (
            <div data-slot="stage-path-ends" className="flex flex-wrap gap-2">
              {ends.map((one) => (
                <Button
                  key={one.id}
                  variant="outline"
                  size="sm"
                  disabled={move.pending}
                  focusableWhenDisabled
                  onClick={(event) => {
                    opener.current = event.currentTarget as HTMLElement;
                    setNote("");
                    setLacking(false);
                    setTold(null);
                    setAsking({ to: one.id, from: current });
                  }}
                >
                  {labels.endAs(one.label)}
                </Button>
              ))}
            </div>
          )}
          {region}
        </>
      ),
    },
    useMergedRefs(root, ref) as ForwardedRef<HTMLElement>,
    { "data-size": size },
  );
});
