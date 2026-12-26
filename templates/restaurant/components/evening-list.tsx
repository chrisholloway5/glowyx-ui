"use client";

import {
  Button,
  DateTile,
  downloadFile,
  formatDate,
  type InstantLike,
  icsBlob,
  toIcs,
  useNow,
} from "glowyx-ui";
import { CalendarPlus } from "lucide-react";
import { hours, money } from "@/content/house";
import { place, site } from "@/content/site";
import { evenings } from "@/content/words";
import { priceOf } from "@/lib/prices";
import { type Night, nextEvenings } from "@/lib/tables";

/** Your own, so that a file that is opened twice changes the entry and doesn't double it. */
const domain = new URL(site.url).hostname;
const { lines, city, postcode } = place.address;
export const address = [...lines, city, postcode].join(", ");

function putIntoCalendar({ id, day, name, about, start, end }: Night) {
  const event = {
    id: `${id}-${day}`,
    title: `${name}, ${site.name}`,
    start,
    end,
    description: about,
    location: `${site.name}, ${address}`,
  };
  const text = toIcs([event], { domain, timeZone: hours.timeZone });
  downloadFile(icsBlob(text), `${id}-${day}.ics`);
}

export interface EveningListProps {
  /** When the page was made. The reader's own clock counts as soon as it is known. */
  now: InstantLike;
  /** How many. */
  most: number;
  /** On the first page: beside each other, and without the buttons. */
  short?: boolean;
}

/** The next evenings, by their rules. What is over goes away by itself. */
export function EveningList({ now: made, most, short = false }: EveningListProps) {
  const now = useNow({ every: "hour", now: made }) ?? made;
  const nights = nextEvenings(now, 366);
  // The first page shows each kind once.
  const shown = (
    short ? nights.filter(({ id }, at) => nights.findIndex((n) => n.id === id) === at) : nights
  ).slice(0, most);
  const { locale } = money;

  if (short) {
    return (
      <ul className="grid gap-10 md:grid-cols-3">
        {shown.map(({ id, day, name, about }) => (
          <li key={id} className="flex flex-col items-center text-center">
            <DateTile
              value={day}
              show={["month", "day", "weekday"]}
              variant="soft"
              locale={locale}
              className="self-center"
            />
            <h3 className="mt-4 text-2xl">{name}</h3>
            <p className="mt-2 max-w-xs text-pretty text-muted-foreground text-sm/6">{about}</p>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul>
      {shown.map((night) => {
        const { id, day, name, about, starts, ends, price, includes, wholeHouse } = night;
        const long = formatDate(day, { locale, dateStyle: "full" });
        const subject = encodeURIComponent(evenings.letter(name, long));
        return (
          <li
            key={`${id}-${day}`}
            className="grid gap-x-8 gap-y-4 border-border border-t py-10 first:border-t-0 sm:grid-cols-[5rem_1fr]"
          >
            <DateTile
              value={day}
              show={["month", "day", "weekday"]}
              variant="soft"
              size="lg"
              locale={locale}
            />
            <div>
              <h2 className="text-3xl">{name}</h2>
              <p className="mt-1 text-sm lining-nums">
                {starts} {evenings.until} {ends} · {priceOf(price)} {evenings.price}
              </p>
              <p className="mt-3 max-w-prose text-pretty">{about}</p>
              <p className="mt-2 text-muted-foreground text-sm">
                {evenings.includes} {includes}. {wholeHouse && evenings.whole}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  render={
                    <a
                      href={`mailto:${site.email}?subject=${subject}`}
                      aria-label={evenings.writeNamed(name, long)}
                    />
                  }
                >
                  {evenings.write}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={evenings.calendarNamed(name, long)}
                  onClick={() => putIntoCalendar(night)}
                >
                  <CalendarPlus aria-hidden="true" />
                  {evenings.calendar}
                </Button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
