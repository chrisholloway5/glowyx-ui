import type { CertificateFieldLabels } from "../components/ui/certificate-field.js";
import { epochOf, type InstantLike } from "./time-zone.js";

export const defaultLabels: CertificateFieldLabels = {
  certificate: "Certificate",
  key: "Private key",
  choose: "Choose a file",
  replace: "Replace",
  replaceCertificate: "Replace certificate",
  replaceKey: "Replace private key",
  keep: "Keep the current one",
  keyAdded: "Private key added. It isn't shown again.",
  keyLocked: "It is locked with a password.",
  subject: "For",
  issuer: "Issued by",
  names: "Names",
  from: "Valid from",
  to: "Valid until",
  serial: "Serial number",
  fingerprint: "Fingerprint",
  unknown: "Unknown",
  copy: (term) => `Copy ${term.toLowerCase()}`,
  copied: "Copied",
  notCopied: "Not copied",
  said: (subject, issuer, until) =>
    `Certificate for ${subject} from ${issuer}, valid until ${until}`,
  chain: (_, text) => `${text} certificates. The first one counts.`,
  endsIn: (days, text) =>
    days === 0 ? "Ends in less than a day" : `Ends in ${text} ${days === 1 ? "day" : "days"}`,
  ended: (date) => `Ended on ${date}`,
  early: (date) => `Not valid before ${date}`,
  uncovered: (name) => <>It doesn't cover {name}</>,
  fits: "The key fits the certificate",
  differs: "The key doesn't fit the certificate",
  unchecked: "Not checked whether the key fits",
  notCertificate: "This isn't a certificate in PEM form",
  keyInstead: "This is a key, not a certificate",
  keyLeft: "A private key stood in the text. It was left out.",
  broken: "This certificate can't be read",
  notKey: "This isn't a private key in PEM form",
  certificateInstead: "This is a certificate, not a key",
  unreadable: "This file couldn't be read",
  noReader: "It can't be read here right now, and is taken as it is",
};

const KEY = "[A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----";
/** A private key, from its first line to its last, or to the end of the text when that is missing. */
const KEYS = new RegExp(`-----BEGIN ${KEY}[\\s\\S]*?(?:-----END ${KEY}[^\\S\\n]*\\n?|$)`, "g");
const BEGINS = new RegExp(`-----BEGIN ${KEY}`);
const ENDS = new RegExp(`-----END ${KEY}`);

/** Whether a private key stands in the text, from its first line to its last. */
export function hasKey(text: string): boolean {
  const start = text.search(BEGINS);
  return start >= 0 && ENDS.test(text.slice(start));
}

/** A text without its private keys, and those keys, also one that was cut. */
export function withoutKeys(text: string): { rest: string; keys: string } {
  if (!BEGINS.test(text)) return { rest: text, keys: "" };
  const rest = text.replace(KEYS, "");
  return { rest: rest.trim() ? rest : "", keys: text.match(KEYS)?.join("") ?? "" };
}

/** What a part says when it can't take a text. */
export type CertificateFieldFault =
  "keyInstead" | "keyLeft" | "notCertificate" | "notKey" | "certificateInstead" | "unreadable";

/** What is wrong with a file for this part: one glance, before any of it gets into the page. */
export function faultOf(
  part: "certificate" | "key",
  text: string,
): CertificateFieldFault | undefined {
  const certificate = text.includes("CERTIFICATE-----");
  if (part === "certificate") {
    return certificate || BEGINS.test(text) ? undefined : "notCertificate";
  }
  return hasKey(text) ? undefined : certificate ? "certificateInstead" : "notKey";
}

export const DAY = 86_400_000;

/** A moment in milliseconds, or NaN for a text that names none. */
export function momentOf(instant: InstantLike): number {
  try {
    return epochOf(instant);
  } catch {
    return Number.NaN;
  }
}

/** A name as a browser writes it: "xn--" for other letters, and an address in its short form. */
function hostOf(text: string): string {
  const [, star = "", host = ""] = /^(\*\.)?\[?([\s\S]*?)[\].]?$/.exec(text) ?? [];
  if (/[^\p{L}\p{M}\p{N}.:_-]/u.test(host)) return text;
  try {
    return star + new URL(`https://${host.includes(":") ? `[${host}]` : host}`).hostname;
  } catch {
    return text;
  }
}

/** Whether one of the names holds for the host: `*.` stands for one label. */
export function covers(names: readonly string[], expected: string): boolean {
  const wanted = hostOf(expected);
  const above = wanted.replace(/^[^.]+/, "*");
  return names.map(hostOf).some((name) => name === wanted || name === above);
}

/** A serial number without its dots, small or large letters and zeros in front. */
export const plainSerial = (serial: string | undefined) =>
  serial
    ?.replace(/[^\da-f]/gi, "")
    .replace(/^0+/, "")
    .toLowerCase();
