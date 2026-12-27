"use client";

import { cn } from "cn";
import {
  CheckIcon,
  ClockIcon,
  type LucideIcon,
  TimerOffIcon,
  Undo2Icon,
  XIcon,
} from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useDeadline } from "../../hooks/use-deadline.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { epochOf, type InstantLike, type TimeZoneId } from "../../lib/time-zone.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { Button } from "./button.js";
import { Callout } from "./callout.js";
import { type Decision, DecisionBox, type DecisionBoxLabels } from "./decision-box.js";
import { RelativeTime } from "./relative-time.js";

export type ReleaseState = "waiting" | "released" | "refused" | "withdrawn" | "expired";

export interface ReleaseField {
  name: string;
  label: string;
  before: ReactNode;
  after: ReactNode;
}

export interface ReleaseChange {
  id: string;
  title: string;
  maker: { id: string; name: string; src?: string | undefined };
  /** When it was made. */
  at: InstantLike;
  /** Why. */
  reason?: string | undefined;
  /** When it can't be released any more. */
  expiresAt?: InstantLike | undefined;
  fields: readonly ReleaseField[];
}

/** The words of a TwoPersonRelease. */
export interface TwoPersonReleaseLabels {
  /** Default "Changed by Mara". */
  madeBy: (name: string) => string;
  /** Default "Runs out". */
  runsOut: string;
  /** Default "Waiting for a second person", "Released", "Refused", "Withdrawn" and "Ran out". */
  state: (state: ReleaseState) => string;
  /** Default "by Ben". */
  decidedBy: (name: string) => string;
  /** The heading of the column, and of the list. Default "Field". */
  field: string;
  /** Default "Before". */
  before: string;
  /** Default "After". */
  after: string;
  /** Default "What changes". */
  changes: string;
  /** Default "empty". */
  empty: string;
  /** Default "Release". */
  release: string;
  /** Default "Refuse". */
  refuse: string;
  /** Default "Withdraw". */
  withdraw: string;
  /** For the maker. Default "You made this change, so somebody else has to release it." */
  own: string;
  /** For somebody who may not. Default "Waiting for somebody who may release it." */
  notAllowed: string;
  /** When a refusal has no reason. Default "Write a reason." */
  reasonMissing: string;
  /** Default "That didn’t work. Try again." */
  failed: string;
}

export const twoPersonReleaseLabels: TwoPersonReleaseLabels = {
  madeBy: (name) => `Changed by ${name}`,
  runsOut: "Runs out",
  state: (state) =>
    ({
      waiting: "Waiting for a second person",
      released: "Released",
      refused: "Refused",
      withdrawn: "Withdrawn",
      expired: "Ran out",
    })[state],
  decidedBy: (name) => `by ${name}`,
  field: "Field",
  before: "Before",
  after: "After",
  changes: "What changes",
  empty: "empty",
  release: "Release",
  refuse: "Refuse",
  withdraw: "Withdraw",
  own: "You made this change, so somebody else has to release it.",
  notAllowed: "Waiting for somebody who may release it.",
  reasonMissing: "Write a reason.",
  failed: "That didn’t work. Try again.",
};

export interface TwoPersonReleaseOwnProps {
  /** The change that waits: who made it, when, why, until when, and what it does to each field. */
  change: ReleaseChange;
  /** Who looks at it: the id of a person. */
  self: string;
  /** Whether that person may release it, if they didn't make it. Default `true`. */
  canRelease?: boolean | undefined;
  /** Where it stands. Past `expiresAt`, a waiting one counts as expired. Default `"waiting"`. */
  state?: ReleaseState | undefined;
  /** Who ended the wait, when, and what they wrote. Default none. */
  decidedBy?: { name: string; at: InstantLike; note?: string | undefined } | undefined;
  /** Shows Release, and runs with the note. A promise keeps the buttons busy. Default none. */
  onRelease?: ((note: string) => unknown) | undefined;
  /** Shows Refuse, and runs with the reason. Default none. */
  onRefuse?: ((reason: string) => unknown) | undefined;
  /** Lets the maker take it back. Default none. */
  onWithdraw?: (() => unknown) | undefined;
  /** More than a list of fields, such as a DiffViewer. It stands below them. Default none. */
  children?: ReactNode | undefined;
  /** The text's size and the buttons'. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The language of the times. Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Whose day it is. Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
  /** The time on the server. Without it the words about time follow once the page is hydrated. */
  now?: InstantLike | undefined;
  /** The words, for another language. */
  labels?: Partial<TwoPersonReleaseLabels> | undefined;
  /** The other words of the box with the buttons, such as "Add a note". */
  decisionLabels?: Partial<DecisionBoxLabels> | undefined;
}

export type TwoPersonReleaseProps = Omit<PartProps<"section">, keyof TwoPersonReleaseOwnProps> &
  TwoPersonReleaseOwnProps;

const marks: Record<ReleaseState, [LucideIcon, string]> = {
  waiting: [ClockIcon, "text-foreground"],
  released: [CheckIcon, "text-foreground"],
  refused: [XIcon, "text-destructive"],
  withdrawn: [Undo2Icon, "text-muted-foreground"],
  expired: [TimerOffIcon, "text-muted-foreground"],
};

const ring =
  "rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

const sizes = { sm: "text-[0.8125rem]/5", md: "text-sm", lg: "text-base" };

const stampOf = (value: InstantLike | undefined) => {
  if (value === undefined) return null;
  try {
    return epochOf(value);
  } catch {
    return null;
  }
};

const isBlank = (value: ReactNode) =>
  value === null || value === undefined || value === "" || typeof value === "boolean";

/** What the maker sees while it waits. */
function Own({
  size,
  words,
  name,
  onWithdraw,
}: {
  size: "sm" | "md" | "lg";
  words: TwoPersonReleaseLabels;
  name: string;
  onWithdraw: (() => Promise<void>) | undefined;
}) {
  const withdraw = useAsyncAction(async () => onWithdraw?.(), { failedMessage: words.failed });
  return (
    <div data-slot="two-person-release-own" className="flex min-w-0 flex-col gap-2">
      <Callout size="sm">{words.own}</Callout>
      {onWithdraw && (
        <Button
          size={size}
          variant="outline"
          className="self-start"
          loading={withdraw.pending}
          aria-label={name}
          onClick={() => void withdraw.run()}
        >
          {words.withdraw}
        </Button>
      )}
      {withdraw.error !== null && (
        <p data-slot="two-person-release-line" role="alert" className="text-destructive">
          {(withdraw.error as Error).message || words.failed}
        </p>
      )}
    </div>
  );
}

/**
 * A change by one person waits until a second one releases it, with what will change in plain sight.
 * It shows the rule: your server has to enforce it.
 */
export const TwoPersonRelease = forwardRef<HTMLElement, TwoPersonReleaseProps>(
  function TwoPersonRelease(
    {
      change,
      self,
      canRelease = true,
      state = "waiting",
      decidedBy,
      onRelease,
      onRefuse,
      onWithdraw,
      children,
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
    const words = { ...twoPersonReleaseLabels, ...labels };
    const id = useId();
    const root = useRef<HTMLElement>(null);
    const ref = useMergedRefs(root, forwardedRef);
    const title = useRef<HTMLDivElement>(null);
    const line = useRef<HTMLParagraphElement>(null);
    const { locale, timeZone, now } = useDateSettings({
      locale: ownLocale,
      timeZone: ownZone,
      now: ownNow,
    });
    const { announce, region } = useAnnounce();
    /** What was pressed here: "waiting" while the answer is on its way, then what came of it. */
    const [pressed, setPressed] = useState<{ id: string; state: ReleaseState } | null>(null);
    // The app's word counts, and what was pressed about another change says nothing of this one.
    if (pressed && (state !== "waiting" || pressed.id !== change.id)) setPressed(null);
    const { expired } = useDeadline(state === "waiting" ? stampOf(change.expiresAt) : null);
    // While an answer is on its way, the buttons don't go away with the time.
    const shown: ReleaseState =
      state === "waiting" ? (pressed?.state ?? (expired ? "expired" : state)) : state;
    const isMaker = change.maker.id === self;

    const act = async (next: ReleaseState, run: () => unknown) => {
      const { id } = change;
      const end = (to: typeof pressed) => setPressed((last) => (last?.id === id ? to : last));
      setPressed({ id, state: "waiting" });
      try {
        await run();
        end({ id, state: next });
      } catch (error) {
        end(null);
        throw error;
      }
    };

    const hydrated = useHydrated();
    const last = useRef<{ id: string; shown: ReleaseState } | null>(null);
    // What had the focus goes with the buttons, or with the last change.
    useFocusHandover(root, `${change.id} ${shown}`, () =>
      last.current?.id === change.id ? line.current : title.current,
    );
    useEffect(() => {
      if (!hydrated) return;
      const before = last.current;
      last.current = { id: change.id, shown };
      // Whoever has the focus there reads it anyway.
      if (before?.id !== change.id || before.shown === shown) return;
      if (root.current?.ownerDocument.activeElement !== line.current)
        announce(`${words.state(shown)}: ${change.title}`);
    });

    const boxLabels: Partial<DecisionBoxLabels> = {
      yes: words.release,
      no: words.refuse,
      reasonMissing: words.reasonMissing,
      failed: words.failed,
      ...decisionLabels,
    };
    const decisions: Decision[] = [];
    if (onRelease) decisions.push("yes");
    if (onRefuse) decisions.push("no");
    const [Icon, tone] = marks[shown];
    const empty = (value: ReactNode) =>
      isBlank(value) ? (
        <span data-slot="two-person-release-empty" className="text-muted-foreground italic">
          {words.empty}
        </span>
      ) : (
        <bdi>{value}</bdi>
      );
    const time = { locale, timeZone, now };

    return usePart(
      "section",
      "two-person-release",
      cn(
        "@container/release flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground wrap-anywhere",
        sizes[size],
      ),
      {
        className,
        ...props,
        children: (
          <>
            <div data-slot="two-person-release-header" className="flex min-w-0 flex-col gap-0.5">
              <div
                ref={title}
                id={`${id}title`}
                tabIndex={-1}
                data-slot="two-person-release-title"
                className={cn("font-semibold", ring)}
              >
                <bdi>{change.title}</bdi>
              </div>
              <div
                data-slot="two-person-release-maker"
                className="flex min-w-0 items-center gap-2 text-muted-foreground"
              >
                {change.maker.src && (
                  <Avatar size="sm" aria-hidden="true">
                    <AvatarImage src={change.maker.src} alt="" />
                    <AvatarFallback>{initialsOf(change.maker.name)}</AvatarFallback>
                  </Avatar>
                )}
                <p data-slot="two-person-release-text" className="min-w-0">
                  {words.madeBy(change.maker.name)}, <RelativeTime value={change.at} {...time} />
                </p>
              </div>
              {change.reason && (
                <p data-slot="two-person-release-reason">
                  <bdi>{change.reason}</bdi>
                </p>
              )}
            </div>
            <p
              ref={line}
              tabIndex={-1}
              data-slot="two-person-release-state"
              className={cn("flex items-start gap-1.5 font-medium", ring, tone)}
            >
              <Icon
                data-slot="two-person-release-icon"
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              <span data-slot="two-person-release-text" className="min-w-0">
                {words.state(shown)}
                {shown !== "waiting" && decidedBy && (
                  <span
                    data-slot="two-person-release-text"
                    className="font-normal text-muted-foreground"
                  >
                    , {words.decidedBy(decidedBy.name)},{" "}
                    <RelativeTime value={decidedBy.at} {...time} />
                  </span>
                )}
                {shown === "waiting" && change.expiresAt !== undefined && (
                  <span
                    data-slot="two-person-release-text"
                    className="font-normal text-muted-foreground"
                  >
                    . {words.runsOut} <RelativeTime value={change.expiresAt} {...time} />
                  </span>
                )}
              </span>
            </p>
            {shown !== "waiting" && decidedBy?.note && (
              <p data-slot="two-person-release-note" className="border-border border-s-2 ps-2">
                <bdi>{decidedBy.note}</bdi>
              </p>
            )}
            {change.fields.length > 0 && (
              <>
                <table
                  data-slot="two-person-release-table"
                  className="hidden w-full table-fixed border-collapse @md/release:table"
                >
                  <caption data-slot="two-person-release-caption" className="sr-only">
                    {words.changes}
                  </caption>
                  <thead>
                    <tr
                      data-slot="two-person-release-row"
                      className="border-border border-b text-muted-foreground"
                    >
                      <th
                        data-slot="two-person-release-head"
                        scope="col"
                        className="w-1/4 py-1.5 pe-3 text-start font-medium"
                      >
                        {words.field}
                      </th>
                      <th
                        data-slot="two-person-release-head"
                        scope="col"
                        className="py-1.5 pe-3 text-start font-medium"
                      >
                        {words.before}
                      </th>
                      <th
                        data-slot="two-person-release-head"
                        scope="col"
                        className="py-1.5 text-start font-medium"
                      >
                        {words.after}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {change.fields.map((field) => (
                      <tr
                        data-slot="two-person-release-row"
                        key={field.name}
                        className="border-border border-b align-top"
                      >
                        <th
                          data-slot="two-person-release-head"
                          scope="row"
                          className="py-1.5 pe-3 text-start font-medium"
                        >
                          {field.label}
                        </th>
                        <td data-slot="two-person-release-cell" className="py-1.5 pe-3">
                          {empty(field.before)}
                        </td>
                        <td data-slot="two-person-release-cell" className="py-1.5 font-medium">
                          {empty(field.after)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <ul
                  data-slot="two-person-release-list"
                  // Safari takes a list without the browser's own numbers for no list.
                  // biome-ignore lint/a11y/noRedundantRoles: see above
                  role="list"
                  aria-label={words.changes}
                  className="flex list-none flex-col gap-3 @md/release:hidden"
                >
                  {change.fields.map((field) => (
                    <li data-slot="two-person-release-item" key={field.name} className="min-w-0">
                      <p data-slot="two-person-release-line" className="font-medium">
                        {field.label}
                      </p>
                      <p>
                        <span data-slot="two-person-release-text" className="text-muted-foreground">
                          {words.before}:{" "}
                        </span>
                        {empty(field.before)}
                      </p>
                      <p>
                        <span data-slot="two-person-release-text" className="text-muted-foreground">
                          {words.after}:{" "}
                        </span>
                        <span data-slot="two-person-release-text" className="font-medium">
                          {empty(field.after)}
                        </span>
                      </p>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {children}
            {shown === "waiting" &&
              (isMaker ? (
                <Own
                  key={change.id}
                  {...{ size, words }}
                  name={`${words.withdraw} ${change.title}`}
                  onWithdraw={onWithdraw && (() => act("withdrawn", onWithdraw))}
                />
              ) : !canRelease ? (
                <p data-slot="two-person-release-not-allowed" className="text-muted-foreground">
                  {words.notAllowed}
                </p>
              ) : decisions.length > 0 ? (
                <DecisionBox
                  key={change.id}
                  size={size}
                  subject={change.title}
                  decisions={decisions}
                  reasonNeeded={["no"]}
                  labels={boxLabels}
                  onDecide={(decision, { note }) =>
                    decision === "yes"
                      ? act("released", () => onRelease?.(note))
                      : act("refused", () => onRefuse?.(note))
                  }
                />
              ) : null)}
            {region}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      {
        "aria-labelledby": `${id}title`,
        "data-state": shown,
        "data-size": size,
        "data-maker": isMaker ? "" : undefined,
      },
    );
  },
);
