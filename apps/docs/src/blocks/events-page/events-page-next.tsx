import { cn } from "cn";
import { buttonVariants, SectionPanel } from "glowyx-ui";
import type { EventDate } from "./events-page-dates";
import type { featured as ourFeatured } from "./events-page-featured";
import { BookLink, EventFacts, type EventWords, sayPrice, sayWhen } from "./events-page-list";

/** The one that nobody should miss, until it is over. */
export function EventsPageNext({
  featured,
  dates,
  words,
  level,
}: {
  featured: typeof ourFeatured;
  dates: readonly EventDate[];
  words: EventWords;
  level: number;
}) {
  const { labels, now } = words;
  const date = dates.find(
    ({ event, to }) => event.id === featured?.id && !event.cancelled && to > now,
  );
  if (!featured || !date) return null;
  const { event } = date;
  const { picture, description } = featured;
  const Heading = `h${Math.min(level, 6)}` as "h2";
  const price = [sayPrice(event, words), event.priceNote].filter(Boolean).join(" · ");
  return (
    <SectionPanel
      className={cn(
        "mb-10 grid min-w-0 grid-cols-1 overflow-hidden p-0! @5xl/section:mb-14",
        picture && "@3xl/section:grid-cols-2",
      )}
    >
      {picture && (
        <div className="relative min-h-32 min-w-0 @lg/section:min-h-48 overflow-hidden @3xl/section:order-last @3xl/section:min-h-80 *:absolute *:inset-0 *:size-full *:object-cover">
          {picture}
        </div>
      )}
      <div className="flex min-w-0 flex-col items-start gap-3 p-6 @max-3xs/section:p-4 @3xl/section:justify-center @3xl/section:p-10">
        <p className="m-0 font-medium text-sm">{labels.next}</p>
        <Heading className="wrap-anywhere m-0 text-balance font-semibold text-3xl tracking-tight @3xl/section:text-4xl">
          {event.title}
        </Heading>
        <p className="m-0 font-medium" suppressHydrationWarning>
          {sayWhen(date, words)}
        </p>
        {/* On a phone the list below is what counts, and the sentence stands on the event's own page. */}
        {description && (
          <p className="m-0 max-w-prose text-pretty @max-lg/section:hidden">{description}</p>
        )}
        <p className="m-0 flex flex-wrap gap-x-4 gap-y-0.5 text-muted-foreground text-sm">
          <EventFacts date={date} words={words} />
          {price && <span suppressHydrationWarning>{price}</span>}
        </p>
        <div className="mt-3 flex flex-wrap gap-3 self-stretch empty:hidden">
          <BookLink date={date} words={words} large />
          {event.href && (
            <a
              href={event.href}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-auto min-h-11 max-w-full whitespace-normal py-2",
              )}
              aria-label={`${labels.details}: ${event.title}`}
            >
              {labels.details}
            </a>
          )}
        </div>
      </div>
    </SectionPanel>
  );
}
