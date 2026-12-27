/*
 * The secrets of the stand-in. It writes none down: it works each of them out again from the number of what it
 * belongs to and from a key. On a server the key is new with each start. In a page, where a demo without a server
 * runs, everybody can read it, so nothing there is a secret at all.
 */

const text = new TextEncoder();
const onServer = typeof window === "undefined";

const key = onServer ? crypto.getRandomValues(new Uint8Array(32)) : text.encode("a sample");

async function sign(hash: "SHA-1" | "SHA-256", secret: Uint8Array, message: Uint8Array) {
  const taken = await crypto.subtle.importKey(
    "raw",
    secret as BufferSource,
    { name: "HMAC", hash },
    false,
    ["sign"],
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", taken, message as BufferSource));
}

const digest = (words: string) => sign("SHA-256", key, text.encode(words));

/** Six digits, or whatever else is wanted, out of the end of a digest. */
function digitsOf(bytes: Uint8Array, length = 6): string {
  const at = (bytes.at(-1) ?? 0) & 15;
  const number =
    (((bytes[at] ?? 0) & 127) << 24) |
    ((bytes[at + 1] ?? 0) << 16) |
    ((bytes[at + 2] ?? 0) << 8) |
    (bytes[at + 3] ?? 0);
  return String(number % 10 ** length).padStart(length, "0");
}

const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ234567";
const lettersOf = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => letters[byte % letters.length]).join("");

/** What stands in the link of a mail. */
export const secretOf = async (id: string) =>
  `${id}.${lettersOf(await digest(`link ${id}`)).slice(0, 26)}`;

/** What stands in a mail to be typed. */
export const codeOf = async (id: string) => digitsOf(await digest(`code ${id}`));

/** Ten codes for the day on which the phone is gone. `batch` counts how often new ones were made. */
export const recoveryCodesOf = (person: string, batch: number) =>
  Promise.all(
    Array.from({ length: 10 }, async (_, at) => {
      const code = lettersOf(await digest(`recovery ${person} ${batch} ${at}`)).toLowerCase();
      return `${code.slice(0, 5)}-${code.slice(5, 10)}`;
    }),
  );

/** What a cookie of the browser holds, so that nobody can make one up. */
export const sealOf = async (id: string) =>
  onServer ? `${id}.${lettersOf(await digest(`cookie ${id}`))}` : id;

/**
 * What it keeps of a password: on a server all of the digest. In a page two of its signs, too few to work out what
 * somebody has typed, and so one wrong password in 256 is taken for the right one there.
 */
export async function markOf(password: string): Promise<string> {
  const mark = lettersOf(await digest(`password ${password}`));
  return onServer
    ? mark
    : Array.from(await digest(mark), (byte) => byte.toString(16))
        .join("")
        .slice(0, 2);
}

/** A number for a name, to count tries by without keeping the name. */
export const tallyOf = async (words: string) =>
  lettersOf(await digest(`tally ${words}`)).slice(0, 8);

const appKey = async (person: string, batch: number) =>
  (await digest(`app ${person} ${batch}`)).slice(0, 20);

/** For an app that shows codes, as its QR code holds it. */
export async function appUri(person: string, batch: number, account: string, issuer: string) {
  const bits = Array.from(await appKey(person, batch), (byte) => byte.toString(2).padStart(8, "0"));
  const base32 = bits
    .join("")
    .match(/.{5}/g)
    ?.map((five) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"[Number.parseInt(five, 2)])
    .join("");
  const name = encodeURIComponent(issuer);
  return `otpauth://totp/${name}:${encodeURIComponent(account)}?secret=${base32}&issuer=${name}`;
}

/** For so long an app shows one code, in milliseconds. */
const STEP = 30_000;

/** What the app shows at a moment: a true one, by RFC 6238, so an app that has read the QR code agrees. */
export async function appCodeOf(person: string, batch: number, at: number): Promise<string> {
  const message = new Uint8Array(8);
  new DataView(message.buffer).setUint32(4, Math.floor(at / STEP));
  return digitsOf(await sign("SHA-1", await appKey(person, batch), message));
}

/**
 * Which of the codes of an app was typed, counted from 1970, or `null` for none of them. A clock that is a little
 * behind or ahead counts as well. Keep the number, and take none that isn't higher: whoever has looked over a shoulder
 * could else use the same code for another minute.
 */
export async function appStepOf(person: string, batch: number, typed: string) {
  const now = Date.now();
  for (const at of [now, now - STEP, now + STEP]) {
    if ((await appCodeOf(person, batch, at)) === typed) return Math.floor(at / STEP);
  }
  return null;
}
