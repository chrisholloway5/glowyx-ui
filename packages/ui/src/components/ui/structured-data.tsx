import type { ReactElement } from "react";
import type { Article } from "../../lib/article-data.js";
import { isPlainDate } from "../../lib/date-utils.js";
import { isoDuration } from "../../lib/media-time.js";
import { timeZoneOffset, toInstant, toWallTime } from "../../lib/time-zone.js";

/** A fact sheet in the words of schema.org. Add what you like to it, or put one inside another. */
export interface SchemaObject {
  "@type": string;
  [property: string]: unknown;
}

export interface SchemaOptions {
  /** The site's own address, "https://brindlemoor.example": search engines want whole addresses. */
  site?: string | undefined;
}

export interface StructuredDataProps {
  /** One fact sheet or several. Nothing is written for `null`, nor for one that says nothing. */
  data: object | null | undefined | readonly (object | null | undefined)[];
}

/** So that no text can end the script element, or a line in it. JSON reads the same signs back. */
const escaped = (json: string) =>
  json.replace(
    /[<>&\u2028\u2029]/g,
    (sign) => `\\u${sign.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );

/** Leaves out what is empty. An object with nothing but its type says nothing either. */
function clean(data: unknown): unknown {
  const json = JSON.stringify(data);
  if (json === undefined) return undefined;
  return JSON.parse(json, (_, value: unknown) => {
    if (value === null || (typeof value === "string" && !value.trim())) return undefined;
    if (Array.isArray(value)) {
      // What was left out of a list has left a hole in it.
      const kept = value.filter(() => true);
      return kept.length ? kept : undefined;
    }
    if (typeof value === "object") {
      return Object.keys(value).some((key) => key !== "@type" && key !== "@context")
        ? value
        : undefined;
    }
    return value;
  });
}

/**
 * Tells search engines what the page is about: one `script` element with JSON-LD, which nobody sees
 * and no browser runs. Say only what the page itself says. It helps them to understand a page and
 * promises no place in their results.
 *
 * ```tsx
 * <StructuredData data={[breadcrumbSchema(trail, { site }), articleSchema(article, { site })]} />
 * ```
 */
export function StructuredData({ data }: StructuredDataProps): ReactElement | null {
  const kept = clean(data);
  if (kept === undefined) return null;
  const sheets = (Array.isArray(kept) ? kept : [kept]) as object[];
  const context = { "@context": "https://schema.org" };
  const all = sheets.length === 1 ? { ...context, ...sheets[0] } : { ...context, "@graph": sheets };
  return (
    <script
      type="application/ld+json"
      data-slot="structured-data"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: React would write quotation marks as entities, which a script doesn't read. `escaped` lets no tag through.
      dangerouslySetInnerHTML={{ __html: escaped(JSON.stringify(all)) }}
    />
  );
}

// ---- What several of them say.

/** Of somebody or something with a page. A text is the name alone. */
export type SchemaName = string | { name: string; href?: string | undefined };

export interface SchemaPlace {
  name?: string | undefined;
  /** As a text, or in its parts. `country` is a code of two letters, such as "GB". */
  address?:
    | string
    | {
        lines?: readonly string[] | undefined;
        city?: string | undefined;
        region?: string | undefined;
        postcode?: string | undefined;
        country?: string | undefined;
      }
    | undefined;
}

export interface SchemaOffer {
  /** Left out when it isn't known. 0 is free. */
  price?: number | string | null | undefined;
  /** "EUR". */
  currency?: string | undefined;
  /** The names of Stock Status, and "sold-out" for a seat. */
  stock?:
    | "in-stock"
    | "low"
    | "pre-order"
    | "back-order"
    | "out-of-stock"
    | "sold-out"
    | "discontinued"
    | undefined;
  /** What this price is for, when there are several: "Under 16". */
  name?: string | undefined;
  /** Where one orders. */
  href?: string | undefined;
  /** When selling begins. */
  from?: string | undefined;
}

type Offers = SchemaOffer | readonly SchemaOffer[];
/** The address of a picture, or of the same one in several shapes. */
type Pictures = string | readonly string[];

/** A database says null where the types say undefined, and that mustn't take the page down either. */
const isGiven = (value: unknown) => value !== undefined && value !== null;

const list = <T,>(value: T | readonly T[] | undefined): readonly T[] =>
  !isGiven(value) ? [] : Array.isArray(value) ? (value as readonly T[]) : [value as T];

/** The whole address, where the site's is known. */
function whole(href: string | undefined, { site }: SchemaOptions): string | undefined {
  if (!href) return undefined;
  try {
    return new URL(href, site).href;
  } catch {
    return href;
  }
}

const pictures = (value: Pictures | undefined, options: SchemaOptions) =>
  list(value).map((picture) => whole(picture, options));

const named = (type: string, value: SchemaName | undefined, options: SchemaOptions) =>
  !value
    ? undefined
    : typeof value === "string"
      ? { "@type": type, name: value }
      : { "@type": type, name: value.name, url: whole(value.href, options) };

function placeOf(place: SchemaPlace | undefined) {
  if (!place) return undefined;
  const { name, address } = place;
  return {
    "@type": "Place",
    name,
    address:
      address && typeof address === "object"
        ? {
            "@type": "PostalAddress",
            streetAddress: address.lines?.join(", "),
            addressLocality: address.city,
            addressRegion: address.region,
            postalCode: address.postcode,
            addressCountry: address.country,
          }
        : address,
  };
}

/**
 * A time as search engines want it: with the offset that the place's clocks have then, or they take it
 * for one of their own zone. A day stays a day, and a time without a zone stays as it is. What can't be
 * read is left out: nobody sees this, so it mustn't take the page down.
 */
function timeOf(time: string | undefined, zone: string | undefined): string | undefined {
  if (!time || isPlainDate(time)) return time || undefined;
  try {
    const fixed = /(Z|[+-]\d\d:\d\d)$/i.test(time);
    if (!zone) {
      // Only to know that it can be read.
      toInstant(fixed ? toWallTime(time, "UTC") : time, "UTC");
      return time;
    }
    const moment = fixed ? time : toInstant(time, zone);
    const minutes = Math.round(timeZoneOffset(moment, zone));
    const two = (value: number) => String(Math.trunc(value)).padStart(2, "0");
    const away = Math.abs(minutes);
    return `${toWallTime(moment, zone, { seconds: true })}${minutes < 0 ? "-" : "+"}${two(away / 60)}:${two(away % 60)}`;
  } catch {
    return undefined;
  }
}

const stocks: Readonly<Record<NonNullable<SchemaOffer["stock"]>, string>> = {
  "in-stock": "InStock",
  low: "LimitedAvailability",
  "pre-order": "PreOrder",
  "back-order": "BackOrder",
  "out-of-stock": "OutOfStock",
  "sold-out": "SoldOut",
  discontinued: "Discontinued",
};

function offersOf(
  offers: Offers | undefined,
  options: SchemaOptions,
  zone?: string,
  page?: string,
) {
  const all = list(offers).map(({ price, currency, stock, name, href, from }) => {
    const known = isGiven(price) && price !== "";
    if (!known && !stock) return undefined;
    return {
      "@type": "Offer",
      name,
      price: known ? price : undefined,
      priceCurrency: known ? currency : undefined,
      availability: stock && `https://schema.org/${stocks[stock]}`,
      validFrom: timeOf(from, zone),
      url: whole(href ?? page, options),
    };
  });
  return all.length === 1 ? all[0] : all;
}

/** Minutes as "PT1H30M". */
const lengthOf = (minutes: number | undefined) => (minutes ? isoDuration(minutes * 60) : undefined);

// ---- One for each kind of page.

export interface SchemaEvent {
  title: string;
  /** The event's own page. */
  href?: string | undefined;
  summary?: string | undefined;
  /** A day, "2026-03-07", or a time at the place, "2026-03-07T14:00". */
  start: string;
  end?: string | undefined;
  /** The place's zone, "Europe/London". */
  timeZone?: string | undefined;
  /**
   * "moved" has a new date, and `previousStart` says the old one. "postponed" has none yet. "online" was
   * to be at a place and isn't any more. Default "planned".
   */
  status?: "planned" | "cancelled" | "moved" | "postponed" | "online" | undefined;
  previousStart?: string | undefined;
  place?: SchemaPlace | undefined;
  /** It can be followed on the net, beside the place or without one. Never needs the link to join. */
  online?: boolean | undefined;
  picture?: Pictures | undefined;
  /** Who plays, speaks or helps. */
  people?: readonly SchemaName[] | undefined;
  host?: SchemaName | undefined;
  offer?: Offers | undefined;
}

const eventStatus = {
  planned: "EventScheduled",
  cancelled: "EventCancelled",
  moved: "EventRescheduled",
  postponed: "EventPostponed",
  online: "EventMovedOnline",
} as const;

/** One event. A cancelled or moved one stays on its page and says so here too. */
export function eventSchema(event: SchemaEvent, options: SchemaOptions = {}): SchemaObject {
  const { timeZone, status = "planned", place, href } = event;
  const online = event.online || status === "online";
  const url = whole(href, options);
  // Or search engines would go on sending people to the place it has left.
  const room = status === "online" ? undefined : placeOf(place);
  const net = online ? { "@type": "VirtualLocation", url } : undefined;
  const mode = online ? (room ? "Mixed" : "Online") : room && "Offline";
  return {
    "@type": "Event",
    name: event.title,
    description: event.summary,
    url,
    image: pictures(event.picture, options),
    startDate: timeOf(event.start, timeZone),
    endDate: timeOf(event.end, timeZone),
    eventStatus: `https://schema.org/${eventStatus[status]}`,
    previousStartDate: status === "moved" ? timeOf(event.previousStart, timeZone) : undefined,
    eventAttendanceMode: mode && `https://schema.org/${mode}EventAttendanceMode`,
    location: room && net ? [room, net] : (room ?? net),
    performer: event.people?.map((one) => named("Person", one, options)),
    organizer: named("Organization", event.host, options),
    offers: offersOf(event.offer, options, timeZone, href),
  };
}

export interface SchemaJob {
  title: string;
  /** The whole text of the job, as HTML or plain. */
  description: string;
  company: SchemaName;
  /** The company's picture mark. */
  logo?: string | undefined;
  href?: string | undefined;
  /** The day it was put up. */
  posted: string;
  /** The last day one can apply, or the moment. Leave it out when there is none. */
  closes?: string | undefined;
  /** It takes nobody any more. */
  closed?: boolean | undefined;
  /** The company's zone: its last day ends at its own midnight. */
  timeZone?: string | undefined;
  /** Where one works. */
  place?: SchemaPlace | undefined;
  /** One can work from home, all the time. */
  remote?: boolean | undefined;
  /** Where people who work from home may live: "Austria", "Portugal". */
  countries?: readonly string[] | undefined;
  kind?: JobKind | readonly JobKind[] | undefined;
  pay?:
    | {
        /** One figure, or both ends of a span. */
        amount?: number | undefined;
        min?: number | undefined;
        max?: number | undefined;
        currency: string;
        per: "hour" | "day" | "week" | "month" | "year";
      }
    | undefined;
  /** One can apply on this very page, without an account. */
  applyHere?: boolean | undefined;
}
export type JobKind =
  | "full-time"
  | "part-time"
  | "contractor"
  | "temporary"
  | "intern"
  | "volunteer"
  | "per-diem"
  | "other";

/**
 * One job. A closed one is `null`, for which Structured Data writes nothing, so that search engines
 * stop sending people. Give `now` to have it closed after its last day: nothing here reads the clock,
 * or a page built in March would not be the one that opens in April.
 */
export function jobSchema(
  job: SchemaJob,
  { now, ...options }: SchemaOptions & { now?: number | Date | undefined } = {},
): SchemaObject | null {
  const { closes, timeZone, pay, countries } = job;
  // A day belongs to it whole. As a day alone, search engines would end it as it begins.
  const end = timeOf(closes && isPlainDate(closes) ? `${closes}T23:59:59` : closes, timeZone);
  if (job.closed) return null;
  if (now !== undefined && end) {
    const last = Date.parse(/(Z|[+-]\d\d:\d\d)$/i.test(end) ? end : `${end}Z`);
    if (Number(now) > last) return null;
  }
  const company = named("Organization", job.company, options);
  return {
    "@type": "JobPosting",
    title: job.title,
    description: job.description,
    url: whole(job.href, options),
    datePosted: timeOf(job.posted, timeZone),
    validThrough: end,
    employmentType: list(job.kind).map((kind) => kind.replace("-", "_").toUpperCase()),
    hiringOrganization: company && { ...company, logo: whole(job.logo, options) },
    jobLocation: placeOf(job.place),
    jobLocationType: job.remote ? "TELECOMMUTE" : undefined,
    applicantLocationRequirements: countries?.map((name) => ({ "@type": "Country", name })),
    baseSalary:
      pay && [pay.amount, pay.min, pay.max].some(isGiven)
        ? {
            "@type": "MonetaryAmount",
            currency: pay.currency,
            value: {
              "@type": "QuantitativeValue",
              value: pay.amount,
              minValue: pay.min,
              maxValue: pay.max,
              unitText: pay.per.toUpperCase(),
            },
          }
        : undefined,
    directApply: job.applyHere,
  };
}

/** An article of Article Data. */
export function articleSchema(
  article: Pick<Article, "title" | "published"> & Partial<Article>,
  {
    type = "Article",
    publisher,
    timeZone = "UTC",
    ...options
  }: SchemaOptions & {
    /** Default "Article". */
    type?: "Article" | "BlogPosting" | "NewsArticle" | undefined;
    /** Whose site it is. */
    publisher?: SchemaName | undefined;
    /** The site's zone, in which its dates are meant. Default "UTC", as in Article Data. */
    timeZone?: string | undefined;
  } = {},
): SchemaObject {
  const { series, words } = article;
  const url = whole(article.href, options);
  return {
    "@type": type,
    headline: article.title,
    description: article.summary,
    url,
    mainEntityOfPage: url,
    image: pictures(article.picture, options),
    datePublished: timeOf(article.published, timeZone),
    dateModified: timeOf(article.updated, timeZone),
    author: article.authors?.map((author) => named("Person", author, options)),
    publisher: named("Organization", publisher, options),
    articleSection: article.topics?.map(({ name }) => name),
    wordCount: words || undefined,
    isPartOf: series && { "@type": "CreativeWorkSeries", name: series.title },
    position: series?.part,
  };
}

/**
 * The trail of pages, from the start page to this one, which needs no `href`. `null` for fewer than
 * two, which lead nowhere.
 */
export function breadcrumbSchema(
  items: readonly { label: string; href?: string | undefined }[],
  options: SchemaOptions = {},
): SchemaObject | null {
  if (items.length < 2) return null;
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map(({ label, href }, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: label,
      item: whole(href, options),
    })),
  };
}

export interface SchemaCourse {
  title: string;
  summary?: string | undefined;
  href?: string | undefined;
  picture?: Pictures | undefined;
  /** The school. */
  provider?: SchemaName | undefined;
  /** The language it is held in: "en". */
  language?: string | undefined;
  /** The work it takes in all. Add it up from the lessons, so that it says what the page says. */
  minutes?: number | undefined;
  /** Default: "online" for a course without a place. */
  mode?: "online" | "on-site" | "mixed" | undefined;
  place?: SchemaPlace | undefined;
  /** When it is held. None for one that can be begun at any time. */
  dates?: readonly { start: string; end?: string | undefined }[] | undefined;
  timeZone?: string | undefined;
  teachers?: readonly SchemaName[] | undefined;
  offer?: Offers | undefined;
}

const courseMode = { online: "Online", "on-site": "Onsite", mixed: "Blended" } as const;

/** A course, with each of its dates. */
export function courseSchema(course: SchemaCourse, options: SchemaOptions = {}): SchemaObject {
  const { place, timeZone, minutes } = course;
  const mode = course.mode ?? (place ? "on-site" : "online");
  const dates: readonly { start?: string; end?: string | undefined }[] = course.dates?.length
    ? course.dates
    : [{}];
  const offers = list(course.offer).map((offer) => {
    const sheet = offersOf(offer, options, timeZone, course.href) as object | undefined;
    if (!sheet || !isGiven(offer.price) || offer.price === "") return sheet;
    return { ...sheet, category: Number(offer.price) === 0 ? "Free" : "Paid" };
  });
  return {
    "@type": "Course",
    name: course.title,
    description: course.summary,
    url: whole(course.href, options),
    image: pictures(course.picture, options),
    inLanguage: course.language,
    provider: named("Organization", course.provider, options),
    offers,
    hasCourseInstance: dates.map(({ start, end }) => ({
      "@type": "CourseInstance",
      courseMode: courseMode[mode],
      courseWorkload: lengthOf(minutes),
      startDate: timeOf(start, timeZone),
      endDate: timeOf(end, timeZone),
      location: placeOf(place),
      instructor: course.teachers?.map((one) => named("Person", one, options)),
    })),
  };
}

export interface SchemaProduct {
  title: string;
  summary?: string | undefined;
  href?: string | undefined;
  picture?: Pictures | undefined;
  brand?: string | undefined;
  /** Your own number for it. */
  sku?: string | undefined;
  /** The number under its bar code. */
  gtin?: string | undefined;
  offer?: Offers | undefined;
  /** What buyers gave it on average, out of 5 or `best`, and how many did. Only what the page shows. */
  rating?: { value: number; count: number; best?: number | undefined } | undefined;
}

/** One thing that the page sells. For a list of things, each has its own page. */
export function productSchema(product: SchemaProduct, options: SchemaOptions = {}): SchemaObject {
  const { rating } = product;
  return {
    "@type": "Product",
    name: product.title,
    description: product.summary,
    url: whole(product.href, options),
    image: pictures(product.picture, options),
    brand: product.brand && { "@type": "Brand", name: product.brand },
    sku: product.sku,
    gtin: product.gtin,
    offers: offersOf(product.offer, options, undefined, product.href),
    aggregateRating:
      rating && rating.count > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: rating.value,
            ratingCount: rating.count,
            bestRating: rating.best,
          }
        : undefined,
  };
}

export interface SchemaRecipe {
  /** "instructions" for something that isn't cooked: sharpening a chisel. Default "recipe". */
  kind?: "recipe" | "instructions" | undefined;
  title: string;
  summary?: string | undefined;
  href?: string | undefined;
  picture?: Pictures | undefined;
  published?: string | undefined;
  authors?: readonly SchemaName[] | undefined;
  /** What comes out: "4 servings". */
  yield?: string | undefined;
  /** Minutes of work before the cooking, minutes of cooking, and all of it. */
  prepMinutes?: number | undefined;
  cookMinutes?: number | undefined;
  totalMinutes?: number | undefined;
  /** As the page writes them for the usual yield: "400 g white beans". */
  ingredients?: readonly string[] | undefined;
  tools?: readonly string[] | undefined;
  steps: readonly (
    | string
    | { title?: string | undefined; text: string; picture?: string | undefined }
  )[];
  /** "Main course". */
  course?: string | undefined;
  /** "Portuguese". */
  cuisine?: string | undefined;
}

/** A recipe, or instructions for anything else. */
export function recipeSchema(record: SchemaRecipe, options: SchemaOptions = {}): SchemaObject {
  const { kind = "recipe", ingredients, tools } = record;
  const steps = record.steps.map((step) => {
    const { title, text, picture } = typeof step === "string" ? { text: step } : step;
    return { "@type": "HowToStep", name: title, text, image: whole(picture, options) };
  });
  const cooked = kind === "recipe";
  return {
    "@type": cooked ? "Recipe" : "HowTo",
    name: record.title,
    description: record.summary,
    url: whole(record.href, options),
    image: pictures(record.picture, options),
    datePublished: timeOf(record.published, undefined),
    author: record.authors?.map((author) => named("Person", author, options)),
    prepTime: lengthOf(record.prepMinutes),
    totalTime: lengthOf(record.totalMinutes),
    tool: tools?.map((name) => ({ "@type": "HowToTool", name })),
    ...(cooked
      ? {
          cookTime: lengthOf(record.cookMinutes),
          recipeYield: record.yield,
          recipeCategory: record.course,
          recipeCuisine: record.cuisine,
          recipeIngredient: ingredients,
          recipeInstructions: steps,
        }
      : {
          yield: record.yield,
          supply: ingredients?.map((name) => ({ "@type": "HowToSupply", name })),
          step: steps,
        }),
  };
}
