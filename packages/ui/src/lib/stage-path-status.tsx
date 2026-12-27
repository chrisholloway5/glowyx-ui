import { cn } from "cn";
import { TriangleAlertIcon, TrophyIcon, XIcon } from "lucide-react";
import { forwardRef } from "react";
import { isPlainDate } from "./date-utils.js";
import { dayBounds, epochOf, type InstantLike, type TimeZoneId } from "./time-zone.js";

const ring =
  "rounded-md focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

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

/** The words of a Stage Path in English. */
export const stagePathWords: StagePathLabels = {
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

/** Milliseconds, a plain day from its start, or nothing for what is missing or can't be read. */
export const timeOf = (at: InstantLike | undefined, zone: TimeZoneId) => {
  if (at === undefined) return undefined;
  try {
    return epochOf(isPlainDate(at) ? dayBounds(at, zone).start : at);
  } catch {
    return undefined;
  }
};

export interface StagePathOutcomeProps {
  kind: "won" | "lost" | undefined;
  title: string;
  /** When it ended, in milliseconds. */
  at: number | undefined;
  reason: string | undefined;
  locale: Intl.LocalesArgument;
  timeZone: TimeZoneId;
}

/** How a Stage Path ended: as what, when and why. */
export const StagePathOutcome = forwardRef<HTMLParagraphElement, StagePathOutcomeProps>(
  function StagePathOutcome({ kind, title, at, reason, locale, timeZone }, ref) {
    return (
      <p
        ref={ref}
        tabIndex={-1}
        data-slot="stage-path-ended"
        data-kind={kind}
        className={cn(
          "flex min-w-0 flex-wrap items-center gap-2 border-2 px-3 py-2 font-medium wrap-anywhere",
          ring,
          kind === "lost" ? "border-destructive" : "border-success",
        )}
      >
        {kind === "lost" ? (
          <XIcon data-slot="stage-path-icon" aria-hidden="true" className="size-4 shrink-0" />
        ) : (
          <TrophyIcon data-slot="stage-path-icon" aria-hidden="true" className="size-4 shrink-0" />
        )}
        <span>{title}</span>
        {at !== undefined && (
          <time
            data-slot="stage-path-time"
            dateTime={new Date(at).toISOString()}
            className="font-normal text-muted-foreground"
            suppressHydrationWarning
          >
            {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone }).format(at)}
          </time>
        )}
        {reason && (
          <span data-slot="stage-path-text" className="font-normal">
            <bdi>{reason}</bdi>
          </span>
        )}
      </p>
    );
  },
);

export interface StagePathAgeProps {
  days: number;
  /** After how many days it counts as long. */
  usual: number | undefined;
  locale: Intl.LocalesArgument;
  labels: {
    inStage: (days: number, written: string) => string;
    tooLong: (days: number, written: string, usual: string) => string;
  };
}

/** How long a Stage Path has been in its stage, and whether that is long. */
export function StagePathAge({ days, usual, locale, labels }: StagePathAgeProps) {
  const numbers = new Intl.NumberFormat(locale);
  const long = usual !== undefined && days > usual;
  return (
    <p
      data-slot="stage-path-since"
      data-long={long || undefined}
      className={cn("flex items-center gap-1.5", long ? "font-medium" : "text-muted-foreground")}
      suppressHydrationWarning
    >
      {long && (
        <TriangleAlertIcon
          data-slot="stage-path-icon"
          aria-hidden="true"
          className="size-4 shrink-0"
        />
      )}
      <bdi suppressHydrationWarning>
        {long
          ? labels.tooLong(days, numbers.format(days), numbers.format(usual as number))
          : labels.inStage(days, numbers.format(days))}
      </bdi>
    </p>
  );
}
