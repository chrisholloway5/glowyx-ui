/**
 * What CookieConsent stores, reads and hands on. Kept free of "use client", so that a server can read
 * an answer too.
 */
import { type RememberedRules, readRemembered } from "./remembered.js";

/** For each category, by its id, whether it is allowed. */
export type Consent = Readonly<Record<string, boolean>>;

/** The name of the cookie, unless the provider has another. */
export const CONSENT_NAME = "cookie-consent";
/** How long an answer counts, in days, unless the provider says otherwise. */
export const CONSENT_DAYS = 180;

/** Takes what was stored for an answer, and nothing else. */
export function parseConsent(raw: unknown): Consent | undefined {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return undefined;
  const answers = Object.entries(raw).filter(([, allowed]) => typeof allowed === "boolean");
  return Object.fromEntries(answers) as Consent;
}

export interface ReadConsentOptions extends Pick<RememberedRules, "version" | "days"> {
  /** The provider's `name`. Default `"cookie-consent"`. */
  name?: string | undefined;
}

/**
 * Reads an answer on a server: `cookieHeader` is the request's `Cookie` header. Give it the same
 * `name`, `version` and `days` as the provider. `null` while nobody has answered: hand the result to
 * the provider's `serverValue`.
 */
export function readConsent(
  cookieHeader: string | null | undefined,
  { name = CONSENT_NAME, version, days = CONSENT_DAYS }: ReadConsentOptions = {},
): Consent | null {
  return readRemembered(cookieHeader, name, { version, days, parse: parseConsent }) ?? null;
}

/** What Google's consent mode calls the things one can allow. */
export type ConsentSignal =
  | "ad_storage"
  | "ad_user_data"
  | "ad_personalization"
  | "analytics_storage"
  | "functionality_storage"
  | "personalization_storage"
  | "security_storage";

const ads: readonly ConsentSignal[] = ["ad_storage", "ad_user_data", "ad_personalization"];
const own: readonly ConsentSignal[] = ["functionality_storage", "personalization_storage"];

/** What the usual ids stand for, for categories that don't say so. */
const usual: Readonly<Record<string, readonly ConsentSignal[]>> = {
  necessary: ["security_storage"],
  essential: ["security_storage"],
  analytics: ["analytics_storage"],
  statistics: ["analytics_storage"],
  marketing: ads,
  advertising: ads,
  ads,
  functional: own,
  preferences: own,
};

interface SignalCategory {
  id: string;
  signals?: readonly ConsentSignal[] | undefined;
}

/** Each signal with "granted" or "denied". What no category speaks for is denied. */
export function consentSignals(
  categories: readonly SignalCategory[],
  consent: Consent,
): Record<ConsentSignal, "granted" | "denied"> {
  const granted = new Set(
    categories
      .filter(({ id }) => consent[id])
      .flatMap(({ id, signals }) => signals ?? (Object.hasOwn(usual, id) ? usual[id] : []) ?? []),
  );
  const all: ConsentSignal[] = [...ads, "analytics_storage", ...own, "security_storage"];
  return Object.fromEntries(
    all.map((signal) => [signal, granted.has(signal) ? "granted" : "denied"]),
  ) as Record<ConsentSignal, "granted" | "denied">;
}

/** Sends a command to Google's tag, by way of `window.dataLayer`. */
// eslint-disable-next-line -- the types of what `arguments` holds
export function tellTag(..._command: unknown[]): void {
  const page = window as unknown as { dataLayer?: unknown[] };
  page.dataLayer ??= [];
  // biome-ignore lint/complexity/noArguments: Google's tag takes no array for a command, only an `arguments`.
  page.dataLayer.push(arguments); // eslint-disable-line -- the same
}
