"use client";

import { cn } from "cn";
import {
  buttonVariants,
  type InstantLike,
  Link,
  SectionItemTitle,
  StickyBar,
  useToday,
} from "glowyx-ui";
import type { similar as ourSimilar } from "./job-page-data";
import { type company, type Job, labels as ourLabels } from "./job-page-data";
import { JobPageFacts } from "./job-page-schema";
import { dayOf, fill } from "./job-page-words";

/** What says whether one can still apply. */
export interface Opening {
  job: Job;
  /** The company's: its last day ends at its own midnight. */
  timeZone: string;
  /** The time on your server, so that its HTML has no form for a job that is closed. */
  now?: InstantLike | undefined;
}

/**
 * A page may have been made weeks ago, so the browser looks again, and once more at midnight. Without `now`
 * nobody knows the day before that, and the job counts as open until then.
 */
export function useOpening({ job: { closes, closed }, timeZone, now }: Opening) {
  const today = useToday({ timeZone, now });
  return {
    isOpen: !closed && (!closes || today === null || closes >= today),
    isLastDay: closes !== undefined && today === closes,
  };
}

interface Words {
  labels?: Partial<typeof ourLabels> | undefined;
  locale: string;
}

/** Until when, as one of the facts. */
export function JobPageUntil({ labels: ownLabels, locale, ...opening }: Opening & Words) {
  const labels = { ...ourLabels, ...ownLabels };
  const { isOpen, isLastDay } = useOpening(opening);
  const { closes, closed } = opening.job;
  if (!isOpen) {
    return closes && !closed
      ? fill(labels.closedOn, { date: dayOf(closes, locale) })
      : labels.closedNow;
  }
  if (!closes) return labels.untilFound;
  return isLastDay ? labels.untilToday : fill(labels.untilDay, { date: dayOf(closes, locale) });
}

/** Says above everything else that it is too late, and what there is instead. */
export function JobPageClosed({
  labels: ownLabels,
  locale,
  similar,
  ...opening
}: Opening & Words & { similar: typeof ourSimilar }) {
  const labels = { ...ourLabels, ...ownLabels };
  const { isOpen } = useOpening(opening);
  const { closes, closed } = opening.job;
  if (isOpen) return null;
  return (
    <div className="mb-10 border-border border-b pb-8 print:mb-4 print:pb-4">
      <SectionItemTitle className="text-2xl/8 tracking-tight">{labels.closed}</SectionItemTitle>
      <p className="mt-2 max-w-[55ch] text-pretty text-muted-foreground">
        {closes && !closed
          ? fill(labels.closedText, { date: dayOf(closes, locale) })
          : labels.closedTextNow}
      </p>
      {similar.length > 0 && (
        <div className="mt-6 print:hidden">
          <p className="font-medium">{labels.similar}</p>
          <ul className="m-0 mt-2 list-none p-0">
            {similar.map(({ title, href, about }) => (
              <li
                key={href}
                className="flex flex-wrap items-baseline justify-between gap-x-6 border-border border-t py-3"
              >
                <Link href={href} className="min-w-0 font-medium">
                  {title}
                </Link>
                {about && <span className="min-w-0 text-muted-foreground text-sm">{about}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** The button beside the text on a wide page, with how long it takes. */
export function JobPageApply({ labels: ownLabels, ...opening }: Opening & Omit<Words, "locale">) {
  const labels = { ...ourLabels, ...ownLabels };
  if (!useOpening(opening).isOpen) return null;
  return (
    <div className="mb-8 border-border border-b pb-8 @max-5xl:hidden print:hidden">
      <a href="#apply" className={cn(buttonVariants({ size: "lg" }), "w-full")}>
        {labels.apply}
      </a>
      <p className="mt-3 text-pretty text-muted-foreground text-sm/6">{labels.effort}</p>
    </div>
  );
}

/** The same at the foot of a phone or a tablet, until the form comes into view. It ends with the text. */
export function JobPageBar({
  labels: ownLabels,
  short,
  ...opening
}: Opening &
  Omit<Words, "locale"> & { /** Beside the button: what it pays. */ short: string | null }) {
  const labels = { ...ourLabels, ...ownLabels };
  if (!useOpening(opening).isOpen) return null;
  return (
    <StickyBar
      edge="bottom"
      stuckOnly
      variant="surface"
      className={cn(
        "mx-[calc(-1*var(--glowyx-container-reach,0px))] w-auto px-[var(--glowyx-container-reach,0px)] @5xl/section:hidden print:hidden",
        // Whoever goes on fast with Tab is on it when it leaves: then it waits for them.
        "has-focus-visible:visible has-focus-visible:translate-y-0 has-focus-visible:opacity-100",
      )}
    >
      <div className="flex min-w-0 items-center justify-between gap-4 py-3">
        {/* Large text on a phone needs all the room for the button. */}
        {short && (
          <p
            className="min-w-0 text-pretty text-sm/5 @max-2xs/section:hidden"
            suppressHydrationWarning
          >
            {short}
          </p>
        )}
        <a
          href="#apply"
          className={cn(
            buttonVariants({ size: "lg" }),
            "h-auto min-h-11 max-w-full shrink-0 @max-2xs/section:grow",
          )}
        >
          {labels.apply}
        </a>
      </div>
    </StickyBar>
  );
}

/**
 * The facts for search engines, which list a job from them. After its last day they are gone, or people would
 * go on being sent here.
 */
export function JobPageSchema({
  now,
  ...facts
}: Opening & { company: typeof company; description: string; url?: string | undefined }) {
  const { isOpen } = useOpening({ ...facts, now });
  return facts.job.sample || !isOpen ? null : <JobPageFacts {...facts} />;
}
