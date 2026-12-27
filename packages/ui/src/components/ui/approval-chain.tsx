"use client";

import { cn } from "cn";
import {
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  type LucideIcon,
  MinusIcon,
  TriangleAlertIcon,
  Undo2Icon,
  XIcon,
} from "lucide-react";
import { type ForwardedRef, forwardRef, type ReactNode, useEffect, useRef, useState } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  type ApprovalChainLabels,
  type ApprovalPerson,
  type ApprovalStep,
  type ApprovalStepStatus,
  approvalChainLabels,
  dayOf,
  factsOf,
  isAway,
  markTones,
  readSteps,
  stateOf,
  today,
  turnOf,
} from "../../lib/approval-steps.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import type { InstantLike, TimeZoneId } from "../../lib/time-zone.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { Button } from "./button.js";
import {
  type Decision,
  type DecisionAnswer,
  DecisionBox,
  type DecisionBoxLabels,
  decisionBoxLabels,
} from "./decision-box.js";
import { RelativeTime } from "./relative-time.js";

/** What one says about a step, with the step it was said about. */
export interface ApprovalDecision extends DecisionAnswer {
  step: ApprovalStep;
}

export interface ApprovalActionsOwnProps {
  /** The steps, as in ApprovalChain. */
  steps: readonly ApprovalStep[];
  /** Who looks at it: the id of a person. Default none. */
  self?: string | undefined;
  /** Runs with the decision of `self` in the open step. A promise keeps the buttons busy. Default none. */
  onDecide?: ((decision: Decision, answer: ApprovalDecision) => unknown) | undefined;
  /** Buttons of 32, 40 or 44px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The words, for another language. */
  labels?: Partial<ApprovalChainLabels> | undefined;
  /** The words of the box. */
  decisionLabels?: Partial<DecisionBoxLabels> | undefined;
}

export type ApprovalActionsProps = Omit<
  PartProps<"div">,
  keyof ApprovalActionsOwnProps | "children"
> &
  ApprovalActionsOwnProps;

/**
 * The DecisionBox of the open step alone, for a page's foot. It draws nothing when it isn't your turn,
 * but for what you have just decided.
 */
export const ApprovalActions = forwardRef<HTMLDivElement, ApprovalActionsProps>(
  function ApprovalActions({ steps, self, onDecide, size, labels, decisionLabels, ...props }, ref) {
    const turn = turnOf(steps, self);
    // One's own decision takes the turn away. The box stays to say it, until there is another turn.
    const [mine, setMine] = useState<{ turn: typeof turn; gone: boolean; round: number }>({
      turn: null,
      gone: false,
      round: 0,
    });
    if (mine.turn && !turn && !mine.gone) setMine({ ...mine, gone: true });
    const again = turn?.step.id === mine.turn?.step.id;
    // The same step once more, such as after a send back, begins anew.
    if (mine.turn && turn && (mine.gone || !again))
      setMine({ turn: null, gone: false, round: mine.round + (again ? 1 : 0) });
    const shown = turn ?? mine.turn;
    if (!shown || !onDecide) return null;
    const words = { ...approvalChainLabels, ...labels };
    return (
      <DecisionBox
        ref={ref}
        key={mine.round}
        data-slot="approval-actions"
        size={size}
        labels={decisionLabels}
        subject={words.subject(shown.number, shown.step.title)}
        onDecide={async (decision, answer) => {
          setMine((last) => ({ ...last, turn: shown }));
          try {
            await onDecide(decision, { ...answer, step: shown.step });
          } catch (error) {
            setMine((last) => ({ ...last, turn: null, gone: false }));
            throw error;
          }
        }}
        {...props}
      />
    );
  },
);

export interface ApprovalChainOwnProps extends ApprovalActionsOwnProps {
  /** Reminds those a step waits for. It shows a button at the open step. Default none. */
  onRemind?: ((step: ApprovalStep, personIds: string[]) => unknown) | undefined;
  /** Why earlier approvals don't count, such as "Prices changed on 3 May". Default none. */
  takenBack?: ReactNode | undefined;
  /** The steps under each other, or side by side where there is room. Default `"vertical"`. */
  orientation?: "vertical" | "horizontal" | undefined;
  /** The language of dates and lists. Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Whose day it is. Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
  /** The time on the server. Without it the words about time follow once the page is hydrated. */
  now?: InstantLike | undefined;
}

export type ApprovalChainProps = Omit<PartProps<"div">, keyof ApprovalChainOwnProps | "children"> &
  ApprovalChainOwnProps;

const marks: Record<ApprovalStepStatus, LucideIcon> = {
  done: CheckIcon,
  open: ArrowRightIcon,
  later: ClockIcon,
  refused: XIcon,
  back: Undo2Icon,
  skipped: MinusIcon,
};

const sizes = { sm: "text-[0.8125rem]/5", md: "text-sm", lg: "text-base" };

function Remind({
  step,
  people,
  onRemind,
  names,
  words,
  announce,
}: {
  step: ApprovalStep;
  people: readonly ApprovalPerson[];
  onRemind: (step: ApprovalStep, personIds: string[]) => unknown;
  names: string;
  words: ApprovalChainLabels;
  announce: (message: string) => void;
}) {
  /** Whom it has reminded. Somebody who comes later can be reminded too. */
  const [sent, setSent] = useState<{ ids: string[]; names: string } | null>(null);
  const ids = people.map((person) => person.id);
  const action = useAsyncAction(async () => {
    await onRemind(step, ids);
  });
  return (
    <div data-slot="approval-chain-remind" className="flex flex-wrap items-center gap-2">
      <Button
        size="sm"
        variant="outline"
        loading={action.pending}
        disabled={ids.every((id) => sent?.ids.includes(id))}
        focusableWhenDisabled
        aria-label={words.remindWho(names)}
        onClick={async () => {
          const result = await action.run();
          if (!result.ok) return;
          setSent({ ids: [...(sent?.ids ?? []), ...ids], names });
          announce(words.reminded(names));
        }}
      >
        {words.remind}
      </Button>
      {sent && (
        <span data-slot="approval-chain-text" className="text-muted-foreground">
          {words.reminded(sent.names)}
        </span>
      )}
      {action.error !== null && (
        <span data-slot="approval-chain-text" role="alert" className="text-destructive">
          {(action.error as Error).message || words.failed}
        </span>
      )}
    </div>
  );
}

/**
 * Who has to agree, in which order, who did, and whose turn it is. It decides nothing about the rules:
 * the app says what state each person is in.
 */
export const ApprovalChain = forwardRef<HTMLDivElement, ApprovalChainProps>(function ApprovalChain(
  {
    steps,
    self,
    onDecide,
    onRemind,
    takenBack,
    orientation = "vertical",
    size = "md",
    locale: ownLocale,
    timeZone: ownZone,
    now: ownNow,
    labels,
    decisionLabels,
    className,
    ...props
  },
  forwardedRef,
) {
  const words = { ...approvalChainLabels, ...labels };
  const root = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const settings = useDateSettings({ locale: ownLocale, timeZone: ownZone, now: ownNow });
  const { locale, timeZone } = settings;
  const time = useNow({ every: "minute", now: settings.now });
  const { announce, region } = useAnnounce();
  const { statuses, open } = readSteps(steps);
  const turn = turnOf(steps, self);
  const list = new Intl.ListFormat(locale, { type: "conjunction" });

  // What was just decided, until the app has taken the box away.
  const decided = useRef<{ step: string; words: string; ok: boolean; said: boolean } | null>(null);
  const [, setSettled] = useState(0);
  const decide = onDecide
    ? async (decision: Decision, answer: ApprovalDecision) => {
        const { step } = answer;
        const subject = words.subject(turn?.number ?? 0, step.title);
        const said = { ...decisionBoxLabels, ...decisionLabels }.decided(decision, subject);
        decided.current = { step: step.id, words: said, ok: false, said: false };
        try {
          await onDecide(decision, answer);
        } catch (error) {
          decided.current = null;
          throw error;
        }
        if (decided.current) decided.current.ok = true;
        setSettled((count) => count + 1);
      }
    : undefined;

  /** The step that had its turn last. */
  const lastOpen = useRef<string | undefined>(undefined);
  // The box goes with the turn, and Remind with those who wait: the step that comes next takes the focus.
  useFocusHandover(root, steps, () => {
    const next = steps[open]?.id ?? lastOpen.current;
    return [...(root.current?.querySelectorAll<HTMLElement>("[data-step]") ?? [])].find(
      (row) => row.dataset.step === next,
    );
  });
  useEffect(() => {
    lastOpen.current = steps[open]?.id ?? lastOpen.current;
    const last = decided.current;
    if (!last?.ok) return;
    // While the box stands, it says by itself what was decided.
    if (turn?.step.id === last.step) last.said = true;
    else {
      if (!last.said) announce(last.words);
      decided.current = null;
    }
  });

  const todayIs = time === null ? null : today(time, timeZone);
  const horizontal = orientation === "horizontal";

  return usePart(
    "div",
    "approval-chain",
    cn(
      "@container/approval flex w-full min-w-0 flex-col gap-3 text-foreground wrap-anywhere",
      sizes[size],
    ),
    {
      className,
      ...props,
      children: (
        <>
          {takenBack && (
            <p
              data-slot="approval-chain-taken-back"
              className="flex items-start gap-2 rounded-md border border-warning bg-card p-3"
            >
              <TriangleAlertIcon
                data-slot="approval-chain-icon"
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              <span data-slot="approval-chain-text" className="min-w-0">
                {takenBack}
              </span>
            </p>
          )}
          <ol
            data-slot="approval-chain-list"
            // Safari takes a list without the browser's own numbers for no list.
            // biome-ignore lint/a11y/noRedundantRoles: see above
            role="list"
            aria-label={words.list}
            className={cn(
              "flex min-w-0 list-none flex-col gap-4",
              horizontal && "@2xl/approval:flex-row @2xl/approval:items-start",
            )}
          >
            {steps.map((step, i) => {
              const status = statuses[i] as ApprovalStepStatus;
              const Icon = marks[status];
              const overdue =
                status === "open" &&
                step.due !== undefined &&
                todayIs !== null &&
                step.due.slice(0, 10) < todayIs;
              const count = step.people.length;
              const facts = factsOf(steps, i, status, words, (day) => dayOf(day, locale, timeZone));
              const waiting = step.people.filter(
                (person) => person.state === "waiting" && person.id !== self,
              );
              const names = list.format(waiting.map((person) => person.name));
              return (
                <li
                  key={step.id}
                  tabIndex={-1}
                  data-slot="approval-chain-step"
                  data-step={step.id}
                  data-status={status}
                  data-overdue={overdue ? "" : undefined}
                  aria-current={status === "open" ? "step" : undefined}
                  className={cn(
                    "relative flex min-w-0 gap-3 rounded-sm",
                    "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
                    horizontal && "@2xl/approval:flex-1 @2xl/approval:flex-col",
                  )}
                >
                  {i < steps.length - 1 && (
                    <span
                      aria-hidden="true"
                      data-slot="approval-chain-line"
                      className={cn(
                        "absolute start-3 top-7 -bottom-4 border-border border-s-2",
                        horizontal &&
                          "@2xl/approval:start-8 @2xl/approval:top-3 @2xl/approval:-end-3 @2xl/approval:bottom-auto @2xl/approval:border-s-0 @2xl/approval:border-t-2",
                      )}
                    />
                  )}
                  <span
                    aria-hidden="true"
                    data-slot="approval-chain-mark"
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full border-2 bg-card [print-color-adjust:exact] [&>svg]:size-3.5",
                      markTones[status],
                    )}
                  >
                    <Icon />
                  </span>
                  <div
                    data-slot="approval-chain-body"
                    className="flex min-w-0 flex-1 flex-col gap-2"
                  >
                    <p data-slot="approval-chain-sentence" suppressHydrationWarning>
                      {words.step(i + 1)}
                      {step.title && (
                        <>
                          ,{" "}
                          <bdi data-slot="approval-chain-name" className="font-medium">
                            {step.title}
                          </bdi>
                        </>
                      )}
                      <span
                        data-slot="approval-chain-text"
                        className="text-muted-foreground"
                        suppressHydrationWarning
                      >{`, ${facts}`}</span>
                      {overdue && (
                        <span
                          data-slot="approval-chain-overdue"
                          className="ms-1.5 inline-flex items-center gap-1 font-medium text-destructive"
                        >
                          <TriangleAlertIcon
                            data-slot="approval-chain-icon"
                            aria-hidden="true"
                            className="size-3.5 shrink-0"
                          />
                          {words.overdue}
                        </span>
                      )}
                    </p>
                    {isAway(step) ? (
                      <p
                        data-slot="approval-chain-warning"
                        data-tone="warning"
                        className="flex items-start gap-1.5 font-medium"
                      >
                        <TriangleAlertIcon
                          data-slot="approval-chain-icon"
                          aria-hidden="true"
                          className="mt-0.5 size-4 shrink-0"
                        />
                        <span data-slot="approval-chain-text" className="min-w-0">
                          {count === 0 ? words.nobody : words.allAway}
                        </span>
                      </p>
                    ) : null}
                    <ul
                      data-slot="approval-chain-people"
                      // biome-ignore lint/a11y/noRedundantRoles: as the steps above
                      role="list"
                      className="flex min-w-0 list-none flex-col gap-2"
                    >
                      {step.people.map((person) => (
                        <li
                          key={person.id}
                          data-slot="approval-chain-person"
                          data-state={person.state}
                          className="flex min-w-0 items-start gap-2"
                        >
                          <Avatar size="sm" aria-hidden="true">
                            {person.src && <AvatarImage src={person.src} alt="" />}
                            <AvatarFallback>{initialsOf(person.name)}</AvatarFallback>
                          </Avatar>
                          <div data-slot="approval-chain-box" className="min-w-0 flex-1">
                            <p>
                              <bdi data-slot="approval-chain-name" className="font-medium">
                                {person.name}
                              </bdi>
                              {person.role && (
                                <span
                                  data-slot="approval-chain-text"
                                  className="text-muted-foreground"
                                >
                                  , {person.role}
                                </span>
                              )}
                              <span
                                data-slot="approval-chain-text"
                                className="text-muted-foreground"
                              >
                                {/* Nobody waits any more in a step that has ended. */}
                                {(person.state !== "waiting" || /open|later/.test(status)) &&
                                  `, ${words.person(person.state)}`}
                                {person.standIn && person.state === "away" && (
                                  <>, {words.standIn(person.standIn)}</>
                                )}
                                {person.at !== undefined && (
                                  <>
                                    {" "}
                                    <RelativeTime
                                      value={person.at}
                                      locale={locale}
                                      timeZone={timeZone}
                                      now={settings.now}
                                    />
                                  </>
                                )}
                              </span>
                            </p>
                            {person.note && (
                              <p
                                data-slot="approval-chain-note"
                                className="border-border border-s-2 ps-2"
                              >
                                <bdi>{person.note}</bdi>
                              </p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                    {onRemind && status === "open" && waiting.length > 0 && (
                      <Remind
                        step={step}
                        people={waiting}
                        onRemind={onRemind}
                        names={names}
                        words={words}
                        announce={announce}
                      />
                    )}
                    {turn?.step.id === step.id && (
                      <ApprovalActions
                        steps={steps}
                        self={self}
                        onDecide={decide}
                        size={size}
                        labels={labels}
                        decisionLabels={decisionLabels}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          {region}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-state": stateOf(steps, self), "data-orientation": orientation, "data-size": size },
  );
});
