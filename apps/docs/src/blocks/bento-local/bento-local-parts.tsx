"use client";

import {
  addDays,
  BentoTileText,
  epochOf,
  formatMoney,
  type InstantLike,
  LocatorMap,
  type LocatorMapDrawing,
  LocatorMapPin,
  OpeningHours,
  OpeningHoursStatus,
  OpeningHoursTable,
  type PlaceFacts,
  toWallTime,
  useNow,
  type Weekday,
  weekdayNames,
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
        className="text-sm/5 @max-3xs/section:text-xs/5 @max-3xs/section:[&_th]:pe-2"
      />
    </OpeningHours>
  );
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
    today === null
      ? undefined
      : [0, 1, 2, 3, 4, 5, 6]
          .map((later) => {
            const date = addDays(today, later);
            return { later, date, day: new Date(`${date}T00:00Z`).getUTCDay() as Weekday };
          })
          .find(({ date, day }) => {
            // On a holiday nobody cooks.
            const special = hours?.overrides?.find((other) => other.date === date);
            const spans = special?.spans ?? hours?.week[day] ?? [];
            return offers[day] && (!hours || spans.length > 0);
          });
  const offer = next && offers[next.day];
  const when = !next
    ? labels.everyDay
    : next.later === 0
      ? labels.today
      : labels.onDay(weekdayNames(locale, "long", 0)[next.day] ?? "");
  return (
    <BentoTileText
      title={
        <>
          <span className="block font-normal text-muted-foreground text-sm/5">{when}</span>
          {offer?.title ?? labels.anyOffer}
        </>
      }
      description={offer?.text}
    >
      {offer?.price !== undefined && (
        <p className="m-0 font-medium text-sm tabular-nums">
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
