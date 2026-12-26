import {
  Link,
  OpeningHours,
  OpeningHoursTable,
  Section,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  at as ourAt,
  holidays as ourHolidays,
  hours as ourHours,
  labels as ourLabels,
  locale as ourLocale,
  phone as ourPhone,
  place as ourPlace,
  text,
} from "./table-booking-data";
import { TableBookingDesk, type TableBookingDeskProps } from "./table-booking-desk";

export interface TableBookingProps
  extends Omit<SectionProps, "title" | "children" | "headingLevel">,
    Omit<TableBookingDeskProps, "headingLevel" | "house"> {
  title?: ReactNode;
  /** The address and a picture, which stand beside the choices with the hours. `null` for the choices alone. */
  place?: typeof ourPlace;
  /** That of the title. What follows a booking is one below. */
  headingLevel?: 1 | 2 | 3 | 4;
}

/** A table for some people, on a day, at a time. It is told as asked for until your answer says that it is certain. */
export function TableBooking({
  title = text.title,
  place = ourPlace,
  times,
  findTimes,
  onBook,
  onCancel,
  booking,
  people,
  most,
  largest,
  ahead,
  groupAhead,
  stay,
  changeHours,
  withWaitingList,
  deposit,
  hours: week = ourHours,
  holidays = ourHolidays,
  at = ourAt,
  phone = ourPhone,
  currency,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 2,
  ...props
}: TableBookingProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const hours = { ...week, overrides: [...(week.overrides ?? []), ...holidays] };
  const Heading = `h${headingLevel + 1}` as "h3";
  return (
    <Section headingLevel={headingLevel} {...props}>
      <div
        className={
          place
            ? "grid min-w-0 grid-cols-1 items-start gap-x-12 gap-y-10 @4xl/section:grid-cols-[minmax(0,30rem)_minmax(0,1fr)]"
            : "mx-auto grid min-w-0 max-w-[30rem] grid-cols-1"
        }
      >
        <div className="mx-auto w-full min-w-0 max-w-[30rem] @2xl/section:rounded-xl @2xl/section:border @2xl/section:border-border @2xl/section:bg-card @2xl/section:p-6 @2xl/section:text-card-foreground @4xl/section:mx-0">
          <SectionHeader className="mb-2 text-start @2xl/section:mb-4">
            <SectionTitle className="text-2xl @2xl/section:text-3xl">{title}</SectionTitle>
          </SectionHeader>
          <TableBookingDesk
            key={booking?.code ?? "new"}
            {...{ times, findTimes, onBook, onCancel, booking, people, most, largest, ahead }}
            {...{ groupAhead, stay, changeHours, withWaitingList, deposit, hours, at, phone }}
            {...{ currency, locale, headingLevel }}
            house={place?.name}
            labels={ownLabels}
          />
        </div>
        {place && (
          <div className="mx-auto grid w-full min-w-0 max-w-[30rem] grid-cols-1 content-start gap-6 @4xl/section:mx-0 @4xl/section:max-w-none">
            {place.picture && (
              <div className="aspect-[3/2] w-full overflow-hidden rounded-xl *:size-full *:object-cover">
                {place.picture}
              </div>
            )}
            <div className="grid min-w-0 grid-cols-1 gap-x-10 gap-y-6 @2xl/section:grid-cols-2">
              <div className="grid min-w-0 content-start gap-2">
                <Heading className="m-0 font-semibold text-base">{labels.hours}</Heading>
                <OpeningHours
                  hours={hours}
                  size="sm"
                  locale={locale}
                  weekStartsOn={1}
                  labels={labels.table}
                  {...(at && { at })}
                  className="max-w-none"
                >
                  <OpeningHoursTable aria-label={labels.hours} />
                </OpeningHours>
              </div>
              <address className="wrap-anywhere grid min-w-0 content-start justify-items-start gap-1 text-sm not-italic">
                <span className="font-semibold text-base">{place.name}</span>
                <span>{place.address}</span>
                {place.href && (
                  <Link href={place.href} tone="default">
                    {labels.way}
                  </Link>
                )}
                {phone && (
                  <Link href={phone.href} tone="default" className="whitespace-nowrap">
                    <bdi dir="ltr">{phone.label}</bdi>
                  </Link>
                )}
              </address>
            </div>
          </div>
        )}
      </div>
    </Section>
  );
}
