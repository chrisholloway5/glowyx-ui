"use client";

import { cn } from "cn";
import { TriangleAlertIcon, TrophyIcon, XIcon } from "lucide-react";
import { forwardRef } from "react";
import { epochOf, type InstantLike, type TimeZoneId } from "./time-zone.js";

const ring =
  "rounded-md focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

/** Milliseconds, or nothing for what is missing or can't be read. */
export const timeOf = (at: InstantLike | undefined) => {
  if (at === undefined) return undefined;
  try {
    return epochOf(at);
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
