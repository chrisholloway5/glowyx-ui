"use client";

import { cn } from "cn";
import {
  formatDate,
  type InstantLike,
  Link,
  LinkArea,
  LinkOverlay,
  PersonMedia,
  SectionItemTitle,
  useToday,
} from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import type { CSSProperties } from "react";
import {
  type Colleague,
  type OpenPlace,
  labels as ourLabels,
  locale as ourLocale,
  note as ourNote,
  people as ourPeople,
  places as ourPlaces,
  timeZone as ourTimeZone,
} from "./team-hiring-data";

export interface TeamHiringPlacesProps {
  places?: readonly OpenPlace[] | undefined;
  timeZone?: string | undefined;
  /** The time on your server, so that its HTML has no place that is closed. */
  now?: InstantLike | undefined;
  locale?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
}

/**
 * The places that are free today. A page may have been made weeks ago, so the browser looks again, and once
 * more at midnight. Without `now` nobody knows the day before that, and all are shown until then.
 */
function useFreePlaces({
  places = ourPlaces,
  timeZone = ourTimeZone,
  now,
}: TeamHiringPlacesProps): readonly OpenPlace[] {
  const today = useToday({ timeZone, now });
  return places.filter(
    ({ href, closes }) => href && (!closes || today === null || closes >= today),
  );
}

/** How many places are free, or that there are none. */
export function TeamHiringCount({
  note = ourNote,
  locale = ourLocale,
  labels: ownLabels,
  ...props
}: TeamHiringPlacesProps & { note?: { label: string; href: string } | null | undefined }) {
  const labels = { ...ourLabels, ...ownLabels };
  const { length: count } = useFreePlaces(props);
  if (count > 0) {
    const form = labels.count[new Intl.PluralRules(locale).select(count)] ?? labels.count.other;
    return (
      <p className="font-medium" suppressHydrationWarning>
        {form?.replace("{count}", new Intl.NumberFormat(locale).format(count))}
      </p>
    );
  }
  return (
    <p className="font-medium">
      {labels.none}
      {note && (
        <>
          {" "}
          <Link href={note.href}>{note.label}</Link>
        </>
      )}
    </p>
  );
}

/** How many stand in a row: the first of these numbers with which nobody sits alone in the last one. */
const rowOf = (count: number, sizes: readonly [number, ...number[]]) =>
  sizes.find((size) => count % size !== 1) ?? sizes[0];

/** The faces, and the empty chairs among them. On a phone, where no role fits between faces, they come below. */
export function TeamHiringPlaces({
  people = ourPeople,
  locale = ourLocale,
  labels: ownLabels,
  ...props
}: TeamHiringPlacesProps & {
  people?: readonly Colleague[] | undefined;
}) {
  const labels = { ...ourLabels, ...ownLabels };
  const places = useFreePlaces(props);
  const total = people.length + places.length;
  /** Behind the colleague it names, or behind everybody. */
  const orderOf = ({ beside }: OpenPlace) => {
    const at = people.findIndex(({ id }) => id === beside);
    return (at < 0 ? people.length : at) * 2 + 1;
  };
  return (
    <div
      className="relative grid grid-cols-[repeat(auto-fill,minmax(min(100%,max(4.5rem,(100%-(var(--phone)-1)*1rem)/var(--phone))),1fr))] gap-x-4 gap-y-6 border-foreground border-t pt-8 @2xl:grid-cols-[repeat(var(--tablet),minmax(0,1fr))] @5xl:grid-cols-[repeat(var(--desk),minmax(0,1fr))] @5xl:gap-x-8 @5xl:gap-y-10"
      style={
        {
          "--phone": rowOf(people.length, [3, 4]),
          "--tablet": rowOf(total, [4, 5, 3]),
          "--desk": rowOf(total, [5, 6, 4]),
        } as CSSProperties
      }
    >
      {people.length > 0 && (
        <>
          <SectionItemTitle className="sr-only">{labels.people}</SectionItemTitle>
          <ul
            // biome-ignore lint/a11y/noRedundantRoles: without a box, some browsers take a list for none
            role="list"
            className="contents"
          >
            {people.map((person, at) => (
              <li
                key={person.id}
                className="min-w-0 @2xl:order-(--order)"
                style={{ "--order": at * 2 } as CSSProperties}
              >
                <PersonMedia person={person} ratio="1/1" className="w-full" />
                <p className="wrap-anywhere mt-2 font-medium text-sm" translate="no">
                  {person.name}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
      {places.length > 0 && (
        <>
          <SectionItemTitle className="col-span-full mt-4 @2xl:sr-only">
            {labels.places}
          </SectionItemTitle>
          <ul
            // biome-ignore lint/a11y/noRedundantRoles: as above
            role="list"
            className="contents"
          >
            {places.map((place) => (
              <LinkArea
                key={`${place.role} ${place.href}`}
                render={<li />}
                className="group/place col-span-full flex min-w-0 flex-col rounded-[min(25%,var(--glowyx-radius-media,var(--radius-xl)))] @max-2xl:-mt-3 @2xl:order-(--order) @2xl:col-span-1"
                style={{ "--order": orderOf(place) } as CSSProperties}
              >
                <Chair place={place} locale={locale} labels={labels} />
                <p className="mt-2 text-muted-foreground text-sm @max-2xl:hidden">{labels.you}</p>
              </LinkArea>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function Chair({
  place: { role, href, about, closes },
  locale,
  labels,
}: {
  place: OpenPlace;
  locale: string;
  labels: typeof ourLabels;
}) {
  const small = "wrap-anywhere text-pretty text-muted-foreground text-sm";
  return (
    <div
      className={cn(
        "flex min-w-0 items-center justify-between gap-4 rounded-[inherit] border border-muted-foreground border-dashed p-4 transition-colors duration-150 group-hover/place:border-primary group-hover/place:bg-primary/5 motion-reduce:transition-none",
        // As high as a portrait is, and higher where the words need it.
        "@2xl:aspect-square @2xl:flex-col @2xl:items-stretch",
      )}
    >
      <div className="min-w-0">
        <p className="wrap-anywhere hyphens-auto text-balance font-semibold text-lg/6">
          <LinkOverlay href={href} variant="quiet" tone="default">
            {role}
            <span className="sr-only">, {labels.open}</span>
          </LinkOverlay>
        </p>
        {about && <p className={cn(small, "mt-1")}>{about}</p>}
        {closes && (
          <p className={cn(small, "mt-1")}>
            {labels.until.replace(
              "{date}",
              formatDate(closes, { locale, parts: { day: "numeric", month: "long" } }),
            )}
          </p>
        )}
      </div>
      <ArrowRightIcon
        aria-hidden="true"
        className="size-5 shrink-0 text-primary transition-[translate] duration-150 group-hover/place:translate-x-1 motion-reduce:transition-none @2xl:self-end rtl:-scale-x-100 rtl:group-hover/place:-translate-x-1"
      />
    </div>
  );
}
