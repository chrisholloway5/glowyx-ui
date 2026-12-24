/**
 * What Email Field knows about addresses: how to clean one, whether it could be one, and which
 * provider was meant. Kept free of "use client", so that a server can use it too.
 */

/** The providers whose names are mistyped most, and those with an ending that is easily mixed up. */
export const emailDomains: readonly string[] = [
  "gmail.com",
  "yahoo.com",
  "hotmail.com",
  "outlook.com",
  "icloud.com",
  "live.com",
  "aol.com",
  "msn.com",
  "me.com",
  "proton.me",
  "protonmail.com",
  "googlemail.com",
  "gmx.de",
  "gmx.net",
  "web.de",
  "yahoo.co.uk",
  "hotmail.co.uk",
  "yahoo.fr",
  "hotmail.fr",
  "orange.fr",
];

/** A domain from a list, however it was written there: "@Example.com" is example.com. */
export const plainDomain = (domain: string) => domain.trim().toLowerCase().replace(/^@/, "");

/** The part behind the last @, in small letters. */
export const domainOf = (email: string) => email.slice(email.lastIndexOf("@") + 1).toLowerCase();

/** Takes the address out of what is copied along with it: spaces, `mailto:` and "Ada <ada@example.com>". */
export function cleanEmail(text: string): string {
  let email = text.trim();
  if (email.endsWith(">")) {
    const inside = email.slice(email.lastIndexOf("<") + 1, -1).trim();
    if (inside.includes("@")) email = inside;
  }
  if (/^mailto:/i.test(email)) {
    // The subject and the like stand behind the question mark.
    email = email.slice(7).split("?")[0] as string;
    try {
      email = decodeURIComponent(email);
    } catch {
      // A percent sign of its own. The address stays as it is.
    }
  }
  return email.trim();
}

/**
 * One @ with something on both sides, and a dot after it. Not more: stricter patterns refuse
 * addresses that get their mail, such as those with a plus or an accent.
 */
export const isEmail = (text: string) => /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(text);

/** How many letters are missing, too many, wrong or swapped with the next. Beyond 2 it doesn't matter. */
function distance(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return Number.POSITIVE_INFINITY;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      let least = Math.min(
        (last[j] as number) + 1,
        (row[j - 1] as number) + 1,
        (last[j - 1] as number) + (same ? 0 : 1),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        least = Math.min(least, (before[j - 2] as number) + 1);
      }
      row.push(least);
    }
    before = last;
    last = row;
  }
  return last[b.length] as number;
}

const FAR = Number.POSITIVE_INFINITY;

/** How far `typed` is from `domain`, or infinitely far if it may well be somebody's own domain. */
function farFrom(typed: string, domain: string): number {
  if (typed === domain) return 0;
  const dot = domain.indexOf(".");
  const name = domain.slice(0, dot);
  const ending = domain.slice(dot + 1);
  const typedDot = typed.indexOf(".");
  // "gmail" and "gmailcom".
  if (typedDot < 0) return typed === name || typed === domain.replaceAll(".", "") ? 1 : FAR;
  const typedName = typed.slice(0, typedDot);
  const typedEnding = typed.slice(typedDot + 1);

  // A short name has a real neighbour at every letter: gmx, aol and web must be right.
  const nameOff = distance(typedName, name);
  if (nameOff > (name.length < 5 ? 0 : name.length < 8 ? 1 : 2)) return FAR;
  // People seldom get the first letter wrong, and mail.com, ymail.com and cloud.com are real.
  const isSwapped = typedName[0] === name[1] && typedName[1] === name[0];
  if (nameOff > 0 && typedName[0] !== name[0] && !isSwapped) return FAR;

  const endingOff = distance(typedEnding, ending);
  if (endingOff > 1) return FAR;
  // Two letters are a country, and each one is real, as is web.dev beside web.de. One letter isn't.
  if (endingOff === 1 && ending.length === 2 && typedEnding.length > 1) return FAR;
  return nameOff + endingOff;
}

/**
 * The address that was probably meant: `ada@gmial.com` gives `ada@gmail.com`. `null` if nothing seems
 * wrong, which is so for every domain that isn't close to one of `domains`. The part before the @ is
 * never touched.
 */
export function suggestEmail(
  text: string,
  domains: readonly string[] = emailDomains,
): string | null {
  const email = cleanEmail(text);
  const at = email.lastIndexOf("@");
  if (at < 1 || email.indexOf("@") !== at || /\s/.test(email)) return null;
  const known = domains.map(plainDomain);
  const written = domainOf(email);
  if (!written || known.includes(written)) return null;
  // A comma is next to the dot, and a dot is easily doubled.
  const typed = written.replace(/[,.]+/g, ".").replace(/\.$/, "");
  let best: string | null = null;
  let least = FAR;
  for (const domain of known) {
    const far = farFrom(typed, domain);
    if (far < least) {
      least = far;
      best = domain;
    }
  }
  return best && `${email.slice(0, at)}@${best}`;
}
