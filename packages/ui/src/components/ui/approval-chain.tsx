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
import {
  type ComponentPropsWithoutRef,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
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
  initials,
  readSteps,
  today,
  turnOf,
} from "../../lib/approval-steps.js";
import type { InstantLike, TimeZoneId } from "../../lib/time-zone.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { Button } from "./button.js";
import {
  type Decision,
  type DecisionAnswer,
  DecisionBox,
  type DecisionBoxLabels,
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
  ComponentPropsWithoutRef<"div">,
  keyof ApprovalActionsOwnProps | "children"
> &
  ApprovalActionsOwnProps;

/** The DecisionBox of the open step alone, for a page's foot. It draws nothing when it isn't your turn. */
export const ApprovalActions = forwardRef<HTMLDivElement, ApprovalActionsProps>(
  function ApprovalActions({ steps, self, onDecide, size, labels, decisionLabels, ...props }, ref) {
    const turn = turnOf(steps, self);
    if (!turn || !onDecide) return null;
    const words = { ...approvalChainLabels, ...labels };
    return (
      <DecisionBox
        ref={ref}
        key={turn.step.id}
        data-slot="approval-actions"
        size={size}
        labels={decisionLabels}
        subject={words.subject(turn.number, turn.step.title)}
        onDecide={(decision, answer) => onDecide(decision, { ...answer, step: turn.step })}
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

const marks: Record<ApprovalStepStatus, [LucideIcon, string]> = {
  done: [CheckIcon, "border-success bg-success text-success-foreground"],
  open: [ArrowRightIcon, "border-primary text-primary [&>svg]:rtl:-scale-x-100"],
  later: [ClockIcon, "border-input border-dashed text-muted-foreground"],
  refused: [XIcon, "border-destructive bg-destructive text-destructive-foreground"],
  back: [Undo2Icon, "border-warning bg-warning text-warning-foreground [&>svg]:rtl:-scale-x-100"],
  skipped: [MinusIcon, "border-input border-dashed text-muted-foreground"],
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
  const [sent, setSent] = useState(false);
  const action = useAsyncAction(async () => {
    await onRemind(
      step,
      people.map((person) => person.id),
    );
  });
  return (
    <div data-slot="approval-chain-remind" className="flex flex-wrap items-center gap-2">
      <Button
        size="sm"
        variant="outline"
        loading={action.pending}
        disabled={sent}
        focusableWhenDisabled
        aria-label={words.remindWho(names)}
        onClick={async () => {
          const result = await action.run();
          if (!result.ok) return;
          setSent(true);
          announce(words.reminded(names));
        }}
      >
        {words.remind}
      </Button>
      {sent && (
        <span data-slot="approval-chain-text" className="text-muted-foreground">
          {words.reminded(names)}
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

  // The one that was just decided about, until the app has taken the box away.
  const decided = useRef<{ step: string; decision: Decision; ok: boolean } | null>(null);
  const [, setSettled] = useState(0);
  const decide = onDecide
    ? async (decision: Decision, answer: ApprovalDecision) => {
        decided.current = { step: answer.step.id, decision, ok: false };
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

  useEffect(() => {
    const last = decided.current;
    if (!last?.ok || turn?.step.id === last.step) return;
    decided.current = null;
    const box = root.current;
    if (!box) return;
    const number = steps.findIndex((step) => step.id === last.step);
    const boxWords = decisionLabels?.decided;
    const subject = words.subject(number + 1, steps[number]?.title);
    announce(
      boxWords
        ? boxWords(last.decision, subject)
        : `${words.status(last.decision === "yes" ? "done" : last.decision === "no" ? "refused" : "back")}: ${subject}`,
    );
    const next = steps[open]?.id ?? last.step;
    const active = box.ownerDocument.activeElement;
    // Not from somewhere else, where somebody has gone to meanwhile.
    if (active && active !== box.ownerDocument.body && !box.contains(active)) return;
    [...box.querySelectorAll<HTMLElement>("[data-step]")]
      .find((row) => row.dataset.step === next)
      ?.focus();
  });

  const isRefused = statuses.includes("refused");
  const isBack = statuses.includes("back");
  const state = isRefused
    ? "refused"
    : isBack
      ? "back"
      : steps.length > 0 && open < 0
        ? "done"
        : turn
          ? "mine"
          : steps.every((step) => step.people.every((person) => person.state === "waiting"))
            ? "waiting"
            : "running";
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
              const [Icon, tone] = marks[status];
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
              const away = count > 0 && step.people.every((p) => p.state === "away" && !p.standIn);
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
                      tone,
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
                    {count === 0 || away ? (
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
                            <AvatarFallback>{initials(person.name)}</AvatarFallback>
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
                                {`, ${words.person(person.state)}`}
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
    { "data-state": state, "data-orientation": orientation, "data-size": size },
  );
});
