"use client";

import { cn } from "cn";
import { PersonMedia, type Testimonial, useCarousel } from "glowyx-ui";
import type { labels as ourLabels } from "./testimonials-carousel-data";

/** "2 of 7". At the end of the row the last quote is in view, whichever stands first. */
export function QuotesCount({
  label,
  className,
}: {
  label: typeof ourLabels.count;
  className?: string;
}) {
  const { index, count, canNext, canPrevious } = useCarousel();
  if (count < 2) return null;
  const isAtEnd = !canNext && canPrevious;
  return (
    <p
      // The buttons say it themselves, so nobody hears it twice.
      aria-hidden="true"
      className={cn(
        "m-0 whitespace-nowrap text-muted-foreground text-sm tabular-nums",
        // Until the page is measured, only the stylesheet knows whether all quotes are in view.
        canNext || canPrevious ? "[display:var(--glowyx-carousel-controls,block)]" : "hidden",
        className,
      )}
    >
      {label(isAtEnd ? count : index + 1, count)}
    </p>
  );
}

/** The portraits of all who speak. One press leads to their words. */
export function QuotesPeople({
  quotes,
  labels,
}: {
  quotes: readonly Testimonial[];
  labels: typeof ourLabels;
}) {
  const { index, goTo } = useCarousel();
  if (quotes.length < 2) return null;
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would take part in a form
    <div
      role="group"
      aria-label={labels.people}
      className="flex flex-wrap gap-1.5 noscript:hidden @2xl:gap-3"
    >
      {quotes.map(({ id, person }, at) => {
        const isCurrent = at === index;
        const role = [person.role, person.company].filter(Boolean).join(labels.separator);
        return (
          <button
            key={id}
            type="button"
            aria-label={labels.show(person.name, role)}
            aria-current={isCurrent ? "true" : undefined}
            onClick={() => goTo(at)}
            className={cn(
              "box-border size-11 cursor-(--glowyx-cursor-action,pointer) rounded-full border-2 bg-transparent p-0.5 transition-[border-color,opacity] duration-150 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring motion-reduce:transition-none @2xl:size-14",
              isCurrent
                ? "border-primary forced-colors:border-[Highlight]"
                : "border-transparent opacity-65 hover:opacity-100",
            )}
          >
            <span aria-hidden="true" className="block size-full">
              <PersonMedia
                person={{ id, name: person.name, picture: person.picture }}
                shape="circle"
                className="size-full"
              />
            </span>
          </button>
        );
      })}
    </div>
  );
}
