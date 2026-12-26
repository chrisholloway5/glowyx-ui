"use client";

import {
  Button,
  DateTile,
  downloadFile,
  IconButton,
  type InstantLike,
  icsBlob,
  toIcs,
  useNow,
} from "glowyx-ui";
import { CalendarPlus } from "lucide-react";
import { hours, money } from "@/content/house";
import { site } from "@/content/site";
import { evenings } from "@/content/words";
import { calendarDomain, whereWeAre } from "@/lib/calendar";
import { sayDay } from "@/lib/moments";
import { priceOf } from "@/lib/prices";
import { type Night, nextEvenings } from "@/lib/tables";
import { LeaderLine } from "./leader-line";
import { Ornament } from "./ornament";

function putIntoCalendar({ id, day, name, about, start, end }: Night) {
  const event = {
    id: `${id}-${day}`,
    title: `${name}, ${site.name}`,
    start,
    end,
    description: about,
    location: whereWeAre,
  };
  const text = toIcs([event], { domain: calendarDomain, timeZone: hours.timeZone });
  downloadFile(icsBlob(text), `${id}-${day}.ics`);
}

export interface EveningListProps {
  /** When the page was made. The reader's own clock counts as soon as it is known. */
  now: InstantLike;
  /** How many kinds of evenings. Default: all. */
  most?: number;
  /** On the first page: beside each other, with the next date of each alone. */
  short?: boolean;
}

/** How many dates of an evening the page names. */
const DATES = 3;

/** The evenings with their next dates, by their rules. What is over goes away by itself. */
export function EveningList({ now: made, most, short = false }: EveningListProps) {
  const now = useNow({ every: "hour", now: made }) ?? made;
  const { locale } = money;
  const byKind = new Map<string, [Night, ...Night[]]>();
  for (const night of nextEvenings(now, 366)) {
    const others = byKind.get(night.id);
    if (others) others.push(night);
    else byKind.set(night.id, [night]);
  }
  const kinds = [...byKind.values()].slice(0, most);
  const tile = (day: string) => (
    <DateTile
      value={day}
      show={["month", "day", "weekday"]}
      variant="soft"
      size={short ? "md" : "lg"}
      locale={locale}
      className="self-center"
    />
  );

  if (short) {
    return (
      <ul className="grid gap-10 md:grid-cols-3">
        {kinds.map(([{ id, day, name, about }]) => (
          <li key={id} className="flex flex-col items-center text-center">
            {tile(day)}
            <h3 className="mt-4 text-2xl">{name}</h3>
            <p className="mt-2 max-w-xs text-pretty text-muted-foreground text-sm/6">{about}</p>
          </li>
        ))}
      </ul>
    );
  }
  return kinds.map((nights, at) => {
    const [{ id, day, name, about, starts, ends, price, includes, wholeHouse }] = nights;
    return (
      <article key={id} className="flex flex-col items-center not-first:pt-14 text-center">
        {at > 0 && <Ornament className="mb-14" />}
        {tile(day)}
        <h2 className="mt-5 text-balance text-4xl md:text-5xl">{name}</h2>
        <p className="mt-4 max-w-lg text-pretty">{about}</p>
        <p className="mt-4 text-sm">
          {starts} {evenings.until} {ends} · {priceOf(price)} {evenings.price}
        </p>
        <p className="mt-1 text-pretty text-muted-foreground text-sm">
          {evenings.includes} {includes}. {wholeHouse && evenings.whole}
        </p>
        <ul className="mt-6 grid w-full max-w-lg gap-1 text-start">
          {nights.slice(0, DATES).map((night) => {
            const long = sayDay(night.day);
            const subject = encodeURIComponent(evenings.letter(name, long));
            return (
              <li key={night.day}>
                <LeaderLine
                  className="items-center flex-wrap [&>[aria-hidden]]:translate-y-1.5 max-sm:[&>[aria-hidden]]:hidden"
                  name={
                    <span className="whitespace-nowrap font-serif text-lg sm:text-xl">{long}</span>
                  }
                  end={
                    <span className="flex items-center gap-1">
                      <IconButton
                        label={evenings.calendarNamed(name, long)}
                        onClick={() => putIntoCalendar(night)}
                      >
                        <CalendarPlus />
                      </IconButton>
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
                    </span>
                  }
                />
              </li>
            );
          })}
        </ul>
      </article>
    );
  });
}
