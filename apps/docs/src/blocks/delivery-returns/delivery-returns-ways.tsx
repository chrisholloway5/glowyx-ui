"use client";

import {
  formatMoney,
  Price,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";
import { useId, useState } from "react";
import {
  type DeliveryPlace,
  currency as ourCurrency,
  labels as ourLabels,
  locale as ourLocale,
  places as ourPlaces,
} from "./delivery-returns-data";

export interface DeliveryReturnsWaysProps {
  /** One country at a time, or all of them below each other. */
  look?: "choose" | "all" | undefined;
  places?: readonly DeliveryPlace[] | undefined;
  /** The id of the country that shows at the start. Default: the first. */
  defaultPlace?: string | undefined;
  /** Runs with the id of the country that somebody chose, to remember it for the cart. */
  onPlaceChange?: ((id: string) => void) | undefined;
  currency?: string | undefined;
  locale?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  /** Which heading the name of a country is, where all of them show. Default `4`. */
  placeLevel?: 4 | 5 | 6 | undefined;
}

interface WaysProps {
  place: DeliveryPlace;
  /** Of a place without its own. */
  usual: string;
  locale: string;
  labels: typeof ourLabels;
}

/** What each way costs and how long it takes. */
function Ways({ place, usual, locale, labels }: WaysProps) {
  const { ways, note, currency = usual } = place;
  const number = new Intl.NumberFormat(locale);
  return (
    <>
      <dl className="m-0">
        {ways.map(({ label, price, freeFrom, days: [least, most] }) => (
          <div
            key={label}
            className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-border border-t py-4"
          >
            <dt className="min-w-0 wrap-anywhere">
              <span className="block font-medium">{label}</span>
              <span className="block text-muted-foreground text-sm" suppressHydrationWarning>
                {labels.days(number.format(least), number.format(most))}
              </span>
            </dt>
            <dd className="m-0 ms-auto text-end">
              <Price value={price} free={labels.free} currency={currency} locale={locale} />
              {freeFrom !== undefined && (
                <span className="block text-muted-foreground text-sm" suppressHydrationWarning>
                  {labels.freeFrom(formatMoney(freeFrom, { currency, locale, trimZeros: true }))}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {note && <p className="m-0 border-border border-t pt-4 text-sm leading-6">{note}</p>}
    </>
  );
}

/** The prices of the country that is chosen, or of all of them. */
export function DeliveryReturnsWays({
  look = "choose",
  places = ourPlaces,
  defaultPlace,
  onPlaceChange,
  currency = ourCurrency,
  locale = ourLocale,
  labels: ownLabels,
  placeLevel = 4,
}: DeliveryReturnsWaysProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const [chosen, setChosen] = useState(defaultPlace);
  const id = useId();
  const place = places.find((one) => one.id === chosen) ?? places[0];
  const settings = { usual: currency, locale, labels };
  const Heading = `h${placeLevel}` as "h4";
  if (!place) return null;

  const list = (some: readonly DeliveryPlace[]) =>
    some.map((one) => (
      <div key={one.id} className="min-w-0">
        <Heading className="m-0 mb-3 font-semibold text-base wrap-anywhere">{one.label}</Heading>
        <Ways place={one} {...settings} />
      </div>
    ));
  if (look === "all" || places.length === 1) {
    return <div className="grid grid-cols-1 gap-8">{list(places)}</div>;
  }

  return (
    <div>
      <div className="mb-5 flex flex-col gap-2 noscript:hidden">
        <span id={id} className="font-medium text-sm">
          {labels.place}
        </span>
        <Select
          items={places.map(({ id: value, label }) => ({ value, label }))}
          value={place.id}
          onValueChange={(next) => {
            if (!next) return;
            setChosen(next);
            onPlaceChange?.(next);
          }}
        >
          <SelectTrigger aria-labelledby={id} className="w-full max-w-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {places.map(({ id: value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div aria-live="polite" className="noscript:hidden">
        <Ways place={place} {...settings} />
      </div>
      {/* Nobody can choose without scripts, so there all of them stand below each other. */}
      <noscript>
        <div className="grid grid-cols-1 gap-8">{list(places)}</div>
      </noscript>
    </div>
  );
}
