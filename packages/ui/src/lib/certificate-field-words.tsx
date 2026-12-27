import type { CertificateFieldLabels } from "../components/ui/certificate-field.js";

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
  endsIn: (days, text) => `Ends in ${text} ${days === 1 ? "day" : "days"}`,
  ended: (date) => `Ended on ${date}`,
  early: (date) => `Not valid before ${date}`,
  uncovered: (name) => <>It doesn't cover {name}</>,
  fits: "The key fits the certificate",
  differs: "The key doesn't fit the certificate",
  unchecked: "Not checked whether the key fits",
  notCertificate: "This isn't a certificate in PEM form",
  keyInstead: "This is a key, not a certificate",
  broken: "This certificate can't be read",
  notKey: "This isn't a private key in PEM form",
  certificateInstead: "This is a certificate, not a key",
  unreadable: "This file couldn't be read",
};

/** A private key, from its first line to its last, or to the end of the text when that is missing. */
export const KEYS =
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----[^\S\n]*\n?|$)/g;
export const BEGINS = /-----BEGIN [A-Z ]*PRIVATE KEY-----/;
export const WHOLE = /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*-----END [A-Z ]*PRIVATE KEY-----/;

export const DAY = 86_400_000;

/** Whether one of the names holds for the host: `*.` stands for one label. */
export function covers(names: readonly string[], host: string): boolean {
  const wanted = host.toLowerCase();
  return names.some((entry) => {
    const name = entry.toLowerCase();
    return (
      name === wanted ||
      (name.startsWith("*.") && wanted.slice(wanted.indexOf(".")) === name.slice(1))
    );
  });
}
