import { cn } from "cn";
import {
  buttonVariants,
  Section,
  SectionActions,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import { CalendarPlusIcon } from "lucide-react";
import type { ReactNode } from "react";
import { feed as ourFeed, labels as ourLabels, text } from "./events-page-data";
import { featured as ourFeatured } from "./events-page-featured";
import { EventsPageFinder, type EventsPageFinderProps } from "./events-page-finder";

export interface EventsPageProps
  extends Omit<SectionProps, "title" | "children">,
    Omit<EventsPageFinderProps, "headingLevel"> {
  title?: ReactNode;
  description?: ReactNode;
  /** The address of all events as a calendar. */
  feed?: string | null;
}

/** What is on: a list by day, a calendar to jump with, and what somebody can narrow it down by. */
export function EventsPage({
  headingLevel = 1,
  title = text.title,
  description = text.description,
  feed = ourFeed,
  events,
  featured = ourFeatured,
  kinds,
  access,
  state,
  onRetry,
  days,
  ahead,
  back,
  timeZone,
  locale,
  currency,
  at,
  now,
  search,
  labels,
  ...props
}: EventsPageProps) {
  const inCalendar = feed && (
    <a
      href={feed}
      className={cn(
        buttonVariants({ variant: "outline" }),
        "h-auto min-h-10 max-w-full whitespace-normal py-2",
      )}
    >
      <CalendarPlusIcon />
      {labels?.feed ?? ourLabels.feed}
    </a>
  );
  return (
    <Section headingLevel={headingLevel} {...props}>
      <div className="mb-8 flex flex-col gap-x-12 gap-y-6 @3xl:flex-row @3xl:items-end @3xl:justify-between @5xl:mb-12">
        <SectionHeader className="mb-0">
          <SectionTitle size="lg">{title}</SectionTitle>
          {description && <SectionDescription>{description}</SectionDescription>}
        </SectionHeader>
        {inCalendar && (
          <SectionActions className="not-first:mt-0 @max-3xl:hidden @3xl:w-auto @3xl:shrink-0 print:hidden">
            {inCalendar}
          </SectionActions>
        )}
      </div>
      <EventsPageFinder
        headingLevel={headingLevel + 1}
        {...{ events, featured, kinds, access, state, onRetry, days, ahead, back }}
        {...{ timeZone, locale, currency, at, now, search, labels }}
      />
      {/* On a phone the list comes first, and this at its end. */}
      {inCalendar && <div className="mt-6 @3xl:hidden print:hidden">{inCalendar}</div>}
    </Section>
  );
}
