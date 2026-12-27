import {
  BentoGrid,
  BentoTile,
  BentoTileMedia,
  BentoTileText,
  type InstantLike,
  LinkOverlay,
  type PlaceFacts,
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import { NavigationIcon, PhoneIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  access as ourAccess,
  at as ourAt,
  currency as ourCurrency,
  labels as ourLabels,
  locale as ourLocale,
  offers as ourOffers,
  place as ourPlace,
  plan as ourPlan,
  type SmallPlan,
  text,
} from "./bento-local-data";
import { callHref, wayTo } from "./bento-local-links";
import { BentoLocalHours, BentoLocalOffer } from "./bento-local-parts";
import { pictures as ourPictures } from "./bento-local-pictures";
import { BentoLocalPlan } from "./bento-local-plan";

export interface BentoLocalProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  /** What it lacks has no cell, and the others close up. */
  place?: PlaceFacts;
  offers?: typeof ourOffers;
  access?: typeof ourAccess;
  /** The first one is large. */
  pictures?: readonly ReactNode[];
  plan?: SmallPlan | null;
  /** Where the way leads. Default: Google Maps with the address, which is asked nothing before the press. */
  wayHref?: string;
  /** A moment that stands still, for a sample. */
  at?: InstantLike | null;
  /** The time on your server, so that its page says already whether you are open. */
  now?: InstantLike;
  locale?: string;
  currency?: string;
  labels?: Partial<typeof ourLabels>;
}

/** Whether there is something on a day on which it opens. */
const hasOffer = (offers: NonNullable<typeof ourOffers>, hours: PlaceFacts["hours"]) =>
  ([0, 1, 2, 3, 4, 5, 6] as const).some(
    (day) => offers[day] && (!hours || hours.week[day]?.length),
  );

/** On a phone the whole row, or half of it. */
const row = { base: "full", sm: 1 } as const;
/** Two cells side by side have no room for a word where the letters are large and the window is small. */
const half = "@max-3xs/section:col-span-full";

/** One place and what somebody in the street wants to know of it, in small cells in the order of need. */
export function BentoLocal({
  title = text.title,
  description = text.description,
  place = ourPlace,
  offers = ourOffers,
  access = ourAccess,
  pictures = ourPictures,
  plan = ourPlan,
  wayHref = wayTo(place),
  at = ourAt,
  now,
  locale = ourLocale,
  currency = ourCurrency,
  labels: ownLabels,
  ...props
}: BentoLocalProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { phone, address, hours } = place;
  const zone = hours?.timeZone ?? place.timeZone;
  const street = address?.lines.join(", ") ?? place.name;
  const [large, ...others] = pictures;
  const clock = { at, now, locale, labels: ownLabels };

  return (
    <Section {...props}>
      <SectionHeader>
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      <BentoGrid
        columns={{ base: 2, sm: 3, lg: 4 }}
        rowHeight={{ base: "auto", sm: 48 }}
        gap={{ base: 3, sm: 4 }}
        respondTo="container"
      >
        {hours && (
          <BentoTile
            // Between a phone and a desk a third of the width is too narrow for a day and its hours.
            columnSpan={{ base: "full", sm: 2, lg: 1 }}
            rowSpan={{ base: 1, sm: 2 }}
            className="p-6 @max-3xs/section:p-3"
          >
            <BentoLocalHours hours={hours} {...clock} />
          </BentoTile>
        )}
        {phone && (
          <BentoTile
            variant="primary"
            href={callHref(phone)}
            columnSpan={wayHref ? 1 : row}
            className={half}
          >
            <BentoTileText
              icon={<PhoneIcon />}
              title={
                <>
                  <span aria-hidden="true">{labels.ring}</span>
                  <span className="sr-only">{labels.ringNamed(phone)}</span>
                </>
              }
              description={
                <bdi
                  dir="ltr"
                  aria-hidden="true"
                  className="@min-[40rem]/section:whitespace-nowrap"
                >
                  {phone}
                </bdi>
              }
            />
          </BentoTile>
        )}
        {wayHref && (
          <BentoTile
            columnSpan={{ base: phone ? 1 : "full", sm: hours ? 1 : 2, lg: 2 }}
            className={half}
          >
            <BentoTileText
              icon={<NavigationIcon />}
              title={
                // Your server may know the country in it by another name than the browser.
                <LinkOverlay href={wayHref} suppressHydrationWarning>
                  <span aria-hidden="true">{labels.way}</span>
                  <span className="sr-only">{labels.wayNamed(street)}</span>
                </LinkOverlay>
              }
              description={
                <bdi>
                  {street}
                  {address && <>, {address.city}</>}
                </bdi>
              }
            />
            {plan && (
              // Below its words there is no room for the streets around the pin.
              <BentoTileMedia
                placement="side"
                className={hours ? "@max-[64rem]/section:hidden" : "@max-[40rem]/section:hidden"}
              >
                <BentoLocalPlan plan={plan} />
              </BentoTileMedia>
            )}
          </BentoTile>
        )}
        {offers && zone && hasOffer(offers, hours) && (
          <BentoTile variant="muted" columnSpan={row}>
            <BentoLocalOffer {...{ offers, hours, zone, currency }} {...clock} />
          </BentoTile>
        )}
        {large && (
          <BentoTile columnSpan={{ base: "full", sm: 2 }} rowSpan={{ base: 1, sm: 2 }}>
            <BentoTileMedia>{large}</BentoTileMedia>
          </BentoTile>
        )}
        {access && (
          <BentoTile columnSpan={row}>
            <BentoTileText title={access.title} description={access.text} />
          </BentoTile>
        )}
        {others.map((picture, at) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a picture has no other name, and none changes its place
          <BentoTile key={at} columnSpan={row}>
            <BentoTileMedia>{picture}</BentoTileMedia>
          </BentoTile>
        ))}
      </BentoGrid>
    </Section>
  );
}
