import type { SchemaObject, SchemaOptions } from "../components/ui/structured-data.js";
import type { HoursSpan, WeeklyHours } from "./availability-utils.js";
import { countryName } from "./region-data.js";

/**
 * One record for a place. The top bar, the contact part, the footer and the sheet for search engines
 * all read it, so that they still agree after the first holiday. No "use client": a server can read it.
 */

/** A health practice is a "practice". A law firm or a tax adviser is a "service". */
export type PlaceKind = "restaurant" | "practice" | "shop" | "gym" | "hotel" | "service" | "venue";

export interface PlaceAddress {
  /** Street and number, and what else comes before the city. */
  lines: readonly string[];
  city: string;
  /** State or province, where the mail needs it: "OR". */
  region?: string | undefined;
  /** Leave it out where there are none, as in Hong Kong. */
  postcode?: string | undefined;
  /** Two letters: "GB". */
  country: string;
}

export interface PlaceFacts {
  name: string;
  kind: PlaceKind;
  /** Leave it out when nobody can come by. */
  address?: PlaceAddress | undefined;
  /** Where you come to people, by name: `["Leeds", "Bradford"]`. */
  area?: readonly string[] | undefined;
  /** Both, or neither. */
  latitude?: number | undefined;
  longitude?: number | undefined;
  /** In the groups it is read in, best with its calling code: "+44 20 7946 0958". */
  phone?: string | undefined;
  /** For what can't wait until the place opens. */
  emergencyPhone?: string | undefined;
  email?: string | undefined;
  /** Holidays are its `overrides`. It holds the place's zone too. */
  hours?: WeeklyHours | undefined;
  /** Only needed without `hours`. */
  timeZone?: string | undefined;
  /** The place's own page. */
  url: string;
}

/**
 * A `tel:` link for a number as people write it: "+44 (0)20 7946 0958 ext. 12" becomes
 * "tel:+442079460958;ext=12". Without a number there is no link: `undefined`.
 *
 * It throws on a text that isn't one number, since a wrong link would call a stranger. Write
 * "0800 FLOWERS" in digits, and give two numbers a link each.
 */
export function phoneHref(phone: string): string;
export function phoneHref(phone: string | null | undefined): string | undefined;
export function phoneHref(phone: string | null | undefined): string | undefined {
  if (phone === undefined || phone === null) return undefined;
  const plain = phone
    // Full-width digits become plain ones, and the invisible marks of copied numbers go.
    .normalize("NFKC")
    .replace(/\p{Cf}/gu, "")
    // Arabic and Persian digits.
    .replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) & 15))
    .trim();
  // Looks from the first space of a row only: from each of them, a long row would take too long.
  const [, written = "", extension] =
    /^([\s\S]*?)(?:(?<![\s,;])[\s,;]*(?:extension|ext\.?|x|#)[\s:=.]*(\d+))?$/i.exec(plain) ?? [];
  const isInDigits = /^(?:[(\s]*[+*])?[\d\s().[\]/\-\u2010-\u2015\u2212\u30fc\u00b7]*$/.test(
    written,
  );
  // "030 / 1234567" is one number. With seven digits or more on both sides of the slash it is two.
  const isTwo = /^(?:\D*\d){7}[^/]*\/(?:\D*\d){7}/.test(written);
  // The 0 in brackets is dialled at home only, but in Italy and San Marino it is part of the number.
  const isAbroad = /^[(\s]*(?:\+|00)/.test(written);
  const kept =
    isAbroad && !/^\D*(?:00\s*)?(?:39|378)(?!\d)/.test(written)
      ? written.replace(/[([]\s*0\s*[)\]]/, "")
      : written;
  const digits = kept.replace(/\D/g, "");
  // No number in the world has more than 15 digits, without the zeros that lead out of a country.
  if (!isInDigits || isTwo || !digits || digits.replace(/^0+/, "").length > 15) {
    throw new RangeError(`${JSON.stringify(phone)} is not one phone number in digits`);
  }
  const sign = /[+*]/.exec(kept)?.[0] ?? "";
  return `tel:${sign}${digits}${extension ? `;ext=${extension}` : ""}`;
}

/**
 * The number to show: in the groups its owner typed, joined by spaces that don't break. It guesses no
 * groups, as they differ by country. On a page that reads from right to left, put it in an element
 * with `dir="ltr"`, or the groups change places.
 */
export function formatPhone(phone: string): string;
export function formatPhone(phone: string | null | undefined): string | undefined;
export function formatPhone(phone: string | null | undefined): string | undefined {
  return phone?.trim().replace(/\s+/g, "\u00a0");
}

/** Where to: with coordinates, with an address as text, or with both. */
export interface DirectionsTarget {
  name: string;
  /** In one line: "4 Mill Lane, LS1 4AB Leeds, United Kingdom". */
  address?: string | undefined;
  latitude?: number | undefined;
  longitude?: number | undefined;
}

const isNumber = (value: unknown): value is number => Number.isFinite(value);

/** A database says null where the types say undefined. */
const hasPoint = <T extends Pick<PlaceFacts, "latitude" | "longitude">>(
  place: T,
): place is T & { latitude: number; longitude: number } =>
  isNumber(place.latitude) && isNumber(place.longitude);

const googleMaps = ({ address = "", latitude, longitude }: DirectionsTarget) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    latitude === undefined ? address : `${latitude},${longitude}`,
  )}`;

/**
 * A link that shows the way to a place, on every platform: Google Maps in the browser, or in its app
 * where that is installed. It goes to the coordinates if there are any, else to the address. Nothing
 * is asked of the map before somebody presses it. `undefined` for a place nobody can go to.
 *
 * `make` takes another service. The coordinates it gets are both there or both missing:
 *
 * ```ts
 * directionsHref(place, ({ latitude, longitude, address = "" }) =>
 *   latitude === undefined
 *     ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(address)}`
 *     : `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}`,
 * );
 * ```
 */
export function directionsHref(
  place: Pick<PlaceFacts, "name" | "address" | "latitude" | "longitude">,
  make: (target: DirectionsTarget) => string = googleMaps,
): string | undefined {
  const { name } = place;
  const { lines = [], city, region, postcode, country } = place.address ?? {};
  const address = [
    ...lines,
    [postcode, city].filter(Boolean).join(" "),
    region,
    // In full: "CA" is California to a map.
    country && countryName(country, "en"),
  ]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(", ");
  const point = hasPoint(place) && { latitude: place.latitude, longitude: place.longitude };
  if (!point && !address) return undefined;
  return make({ name, ...(address && { address }), ...point });
}

// A venue is no business in the words of schema.org, and as a mere building it would have no email.
const types: Readonly<Record<PlaceKind, string>> = {
  restaurant: "Restaurant",
  practice: "MedicalBusiness",
  shop: "Store",
  gym: "ExerciseGym",
  hotel: "Hotel",
  service: "LocalBusiness",
  venue: "LocalBusiness",
};

const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

/** As search engines want it. A night ends earlier than it starts there too. */
function opening({ start, end }: HoursSpan) {
  const isAllDay = start === "00:00" && end === "00:00";
  // "00:00" to "00:00" is their sign for closed.
  return { "@type": "OpeningHoursSpecification", opens: start, closes: isAllDay ? "23:59" : end };
}

/** "09:00" to "09:00" is no time at all, as in Availability Utils. */
const real = (spans: readonly HoursSpan[]) =>
  spans.filter(({ start, end }) => start !== end || end === "00:00");

/** The days with the same span share an entry. Two spans on a day are two entries. */
function weekOf({ week }: WeeklyHours) {
  const entries = new Map<string, ReturnType<typeof opening> & { dayOfWeek: string[] }>();
  for (const day of [1, 2, 3, 4, 5, 6, 0] as const) {
    for (const span of real(week[day] ?? [])) {
      const key = `${span.start} ${span.end}`;
      const entry = entries.get(key) ?? { ...opening(span), dayOfWeek: [] };
      entry.dayOfWeek.push(`https://schema.org/${weekdays[day]}`);
      entries.set(key, entry);
    }
  }
  return [...entries.values()];
}

function specialsOf({ overrides }: WeeklyHours) {
  // When two have the same date, the last one counts.
  const byDate = new Map((overrides ?? []).map((override) => [override.date, override]));
  return [...byDate.values()].flatMap(({ date, spans, label }) => {
    const open = real(spans).map(opening);
    const closed = { "@type": "OpeningHoursSpecification", opens: "00:00", closes: "00:00" };
    return (open.length ? open : [closed]).map((entry) => ({
      ...entry,
      name: label,
      validFrom: date,
      validThrough: date,
    }));
  });
}

export interface PlaceSchemaOptions extends SchemaOptions {
  /** A closer word of schema.org than the one of the place's `kind`: "Dentist", "LegalService", "Museum". */
  type?: string | undefined;
}

/**
 * The place for search engines, for Structured Data:
 *
 * ```tsx
 * <StructuredData data={placeSchema(place, { type: "Dentist" })} />
 * ```
 *
 * It says what the record says and nothing else. Add to it what the page shows besides, such as
 * `{ ...placeSchema(place), image: "https://…" }`.
 */
export function placeSchema(place: PlaceFacts, options: PlaceSchemaOptions = {}): SchemaObject {
  const { address, area, hours, emergencyPhone } = place;
  let url = place.url;
  try {
    url = new URL(url, options.site).href;
  } catch {
    // Without the site's address a path stays as it is. Nobody sees it, so it mustn't stop the page.
  }
  return {
    "@type": options.type ?? types[place.kind],
    name: place.name,
    url,
    telephone: place.phone,
    email: place.email,
    address: address && {
      "@type": "PostalAddress",
      streetAddress: address.lines.join(", "),
      addressLocality: address.city,
      addressRegion: address.region,
      postalCode: address.postcode,
      addressCountry: address.country,
    },
    geo: hasPoint(place)
      ? { "@type": "GeoCoordinates", latitude: place.latitude, longitude: place.longitude }
      : undefined,
    areaServed: area,
    openingHoursSpecification: hours && weekOf(hours),
    specialOpeningHoursSpecification: hours && specialsOf(hours),
    contactPoint: emergencyPhone
      ? { "@type": "ContactPoint", contactType: "emergency", telephone: emergencyPhone }
      : undefined,
  };
}
