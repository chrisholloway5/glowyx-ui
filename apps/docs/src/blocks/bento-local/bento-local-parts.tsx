"use client";

import {
  addDays,
  availableSpans,
  BentoTileText,
  type DateParts,
  daysBetween,
  epochOf,
  formatDate,
  formatMoney,
  type InstantLike,
  LocatorMap,
  type LocatorMapDrawing,
  LocatorMapPin,
  OpeningHours,
  OpeningHoursStatus,
  OpeningHoursTable,
  type PlaceFacts,
  type PlainDate,
  toWallTime,
  useNow,
  type Weekday,
} from "glowyx-ui";
import { type CSSProperties, useMemo } from "react";
import { labels as ourLabels, type offers as ourOffers, type SmallPlan } from "./bento-local-data";

type OwnLabels = Partial<typeof ourLabels> | undefined;

interface Clock {
  at: InstantLike | null;
  now: InstantLike | undefined;
}

/** Whether it is open, and the hours of the week. Both come from the one list, by the clock of the place. */
export function BentoLocalHours({
  hours,
  at,
  now,
  locale,
  labels: ownLabels,
}: Clock & {
  hours: NonNullable<PlaceFacts["hours"]>;
  locale: string;
  labels: OwnLabels;
}) {
  const labels = { ...ourLabels, ...ownLabels };
  return (
    <OpeningHours
      size="sm"
      weekStartsOn={1}
      {...{ hours, locale, labels }}
      {...(at !== null ? { at } : now !== undefined && { now })}
      className="flex h-full max-w-none flex-col justify-between gap-5"
    >
      <p className="m-0 font-semibold text-lg/6">
        <OpeningHoursStatus className="text-base/6" />
      </p>
      <OpeningHoursTable
        aria-label={labels.hours}
        // Large letters on a narrow phone: the hours may break after their dash, or they were cut off.
        className="text-sm/5 @max-3xs/section:text-xs/5 @max-3xs/section:[&_span]:whitespace-normal @max-3xs/section:[&_th]:pe-2 @min-[64rem]/section:[&_th]:pe-2 @min-[74rem]/section:[&_th]:pe-6"
      />
    </OpeningHours>
  );
}

const weekdayOf = (date: PlainDate) => new Date(`${date}T00:00Z`).getUTCDay() as Weekday;
/** How far ahead somebody is told of something, in days: past a holiday, and past the weeks without anybody there. */
const AHEAD = 60;

/** The days on which it is still open from now on. On a holiday nobody cooks, nor once the door is shut. */
function openDays(hours: PlaceFacts["hours"], today: PlainDate, time: number, zone: string) {
  // Without hours nobody knows of a day on which it is closed.
  if (!hours) return Array.from({ length: 7 }, (_, later) => addDays(today, later));
  return availableSpans(hours, {
    start: new Date(time).toISOString(),
    end: new Date(time + AHEAD * 86_400_000).toISOString(),
  }).map(({ start }) => toWallTime(start, zone).slice(0, 10));
}

/** What there is today where the place is, or on the next day that it is open and has something. */
export function BentoLocalOffer({
  offers,
  hours,
  zone,
  at,
  now,
  locale,
  currency,
  labels: ownLabels,
}: Clock & {
  offers: NonNullable<typeof ourOffers>;
  hours: PlaceFacts["hours"];
  zone: string;
  locale: string;
  currency: string;
  labels: OwnLabels;
}) {
  const labels = { ...ourLabels, ...ownLabels };
  const clock = useNow({ now: now ?? null });
  const time = at === null ? clock : epochOf(at);
  const today = time === null ? null : toWallTime(time, zone).slice(0, 10);
  const next =
    today !== null && time !== null
      ? openDays(hours, today, time, zone).find((date) => offers[weekdayOf(date)])
      : undefined;
  const offer = next ? offers[weekdayOf(next)] : undefined;
  const say = (date: PlainDate) => {
    if (date === today) return labels.today;
    // The weekday alone is the one of this week.
    const isNear = today !== null && daysBetween(today, date) < 7;
    const parts: DateParts = isNear
      ? { weekday: "long" }
      : { weekday: "long", day: "numeric", month: "long" };
    return labels.onDay(formatDate(date, { locale, parts }));
  };
  return (
    <BentoTileText
      title={
        <>
          <span
            className="block font-normal text-muted-foreground text-sm/5"
            // A browser writes a day or a price with words of its own, which may be newer than those of your server.
            suppressHydrationWarning
          >
            {next ? say(next) : labels.everyDay}
          </span>
          {offer?.title ?? labels.anyOffer}
        </>
      }
      description={offer?.text}
    >
      {offer?.price !== undefined && (
        <p className="m-0 font-medium text-sm tabular-nums" suppressHydrationWarning>
          {formatMoney(offer.price, { currency, locale })}
        </p>
      )}
    </BentoTileText>
  );
}

/** A drawing of the streets for the eye. The address stands beside it as text, so nobody is told of it twice. */
export function BentoLocalPlan({ plan, name }: { plan: SmallPlan; name: string }) {
  const { size, door, blocks, green, water, waterWidth = 40, bridges } = plan;
  const [width, height] = size;
  const [x, y] = door;
  const map = useMemo<LocatorMapDrawing>(
    () => ({ viewBox: [0, 0, width, height], path: blocks, project: () => ({ x, y }) }),
    [width, height, blocks, x, y],
  );
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={
        {
          "--plan-width": `${width / 10}rem`,
          "--plan-height": `${height / 10}rem`,
          "--from-left": x / width,
          "--from-top": y / height,
        } as CSSProperties
      }
    >
      <div className="absolute top-[calc(50%-var(--from-top)*var(--plan-height)+0.75rem)] start-[calc(50%-var(--from-start)*var(--plan-width))] h-(--plan-height) w-(--plan-width) [--from-start:var(--from-left)] rtl:[--from-start:calc(1-var(--from-left))]">
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${width} ${height}`}
          className="absolute inset-0 size-full fill-none [print-color-adjust:exact] forced-colors:hidden"
        >
          <path
            d={water}
            strokeWidth={waterWidth}
            className="stroke-[color-mix(in_oklab,var(--info)_24%,var(--card))]"
          />
          <path d={bridges} strokeWidth={18} className="stroke-card" />
          <path d={green} className="fill-[color-mix(in_oklab,var(--success)_22%,var(--card))]" />
        </svg>
        <LocatorMap label={name} map={map} view="all" className="absolute inset-0 gap-0">
          {/* Only to be looked at: the cell around it is the link. */}
          <LocatorMapPin tabIndex={-1} value="door" title={name} latitude={0} longitude={0} />
        </LocatorMap>
      </div>
    </div>
  );
}
