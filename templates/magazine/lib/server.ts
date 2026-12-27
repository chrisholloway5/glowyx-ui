import type { SignupFormSubscribe } from "glowyx-ui";
import { addressOf } from "@/content/paper";

/*
 * Stands in for your server. Put a request into each of the functions below, and take out the rest:
 *
 *   const answer = await fetch(addressOf("/api/letters"), { method: "POST", body: formData, signal });
 *   if (!answer.ok) throw new Error(`The server answers ${answer.status}`);
 *
 * Until then nothing is sent. What somebody chose stays in this browser, so that the page behind the link of the
 * mail has something to show. Two addresses show what else can happen: slow@example.com waits for five seconds,
 * and offline@example.com gets no answer.
 */

/** True for as long as this is no server. The forms say so then. */
export const isPretend = true;

export interface Reader {
  email: string;
  /** The ids of their letters, as in content/newsletters.ts. */
  letters: readonly string[];
  /** Whether they have pressed the link in the mail. Before that nothing may be sent. */
  isCertain: boolean;
}

const KEY = "magazine-letters";
/** What this browser holds. Somebody may have switched that off, and then it is forgotten with the page. */
let memory: string | null = null;

function read(): Reader | null {
  let text = memory;
  try {
    text = localStorage.getItem(KEY) ?? text;
  } catch {}
  try {
    const found: unknown = JSON.parse(text ?? "null");
    if (typeof found !== "object" || found === null) return null;
    const { email, letters, isCertain } = found as Partial<Reader>;
    return typeof email === "string" && Array.isArray(letters)
      ? { email, letters: letters.map(String), isCertain: isCertain === true }
      : null;
  } catch {
    return null;
  }
}

function write(reader: Reader | null): void {
  memory = reader && JSON.stringify(reader);
  try {
    if (memory) localStorage.setItem(KEY, memory);
    else localStorage.removeItem(KEY);
  } catch {}
}

async function answer(email = ""): Promise<void> {
  await new Promise((done) => setTimeout(done, email === "slow@example.com" ? 5000 : 600));
  if (email === "offline@example.com") throw new Error("No server is there.");
}

/**
 * Takes an address for some letters. Your server sends the mail with the link that makes it certain, and answers the
 * same for an address that it knows already: else the form tells anybody who reads your letters.
 */
export const subscribe: SignupFormSubscribe = async ({ email, topics = [] }) => {
  await answer(email);
  write({ email, letters: topics.length > 0 ? topics : ["sunday"], isCertain: false });
  return { confirm: true };
};

/**
 * Whose link it is, by the sign at its end: /letters/confirm#k7Qx…. A sign works for two days, and once. `null` for
 * one that leads to nobody. Here every sign leads to whoever signed up in this browser.
 */
export async function readerOf(_sign: string): Promise<Reader | null> {
  await answer();
  return read();
}

/**
 * Makes it certain. Only a press on a button calls this: many mail boxes open every link by themselves. It answers
 * with the reader's lasting sign, the one at the foot of their letters, so that they can change them at once. `null`
 * if the sign leads to nobody any more, as when the address was forgotten in another window.
 */
export async function confirm(sign: string): Promise<string | null> {
  await answer(read()?.email);
  const reader = read();
  if (reader) write({ ...reader, isCertain: true });
  return reader && sign;
}

/** Forgets an address and everything that belongs to it. */
export async function forget(_sign: string): Promise<void> {
  await answer();
  write(null);
}

/** Another choice of letters for whoever has this sign, /letters/yours#k7Qx…. An empty one ends all of them. */
export async function save(
  letters: readonly string[],
  _sign: string = location.hash.slice(1),
): Promise<void> {
  const reader = read();
  await answer(reader?.email);
  write(reader && letters.length > 0 ? { ...reader, letters } : null);
}

/** How many pieces have come out since the page was made, for a reader who has left it open. */
export async function countSince(_since: string): Promise<number> {
  return 0;
}

/** Where the mail stands that a server would send now, so that you can look at it. */
export const sampleMail = addressOf("/mails/confirm.html");
