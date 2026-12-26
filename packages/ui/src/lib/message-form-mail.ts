/**
 * What was typed into a form as a prepared email, for when the form can't be sent.
 * Kept free of "use client" so any module can import it.
 */

export interface MessageFormMail {
  /** The address it goes to. */
  to: string;
  subject: string;
  /** What else was filled in. Each stands in a line above the text. */
  facts: readonly (readonly [label: string, value: string])[];
  /** The message itself. */
  text: string;
  /** Stands at the end where the rest had no room. */
  cut: string;
}

/** Windows hands a program no longer address than about 2,000 characters, and does nothing with one. */
const LONGEST = 1800;

/** Half of a pair, as in a text that was cut through an emoji, can't be written into an address. */
const mend = (text: string) => text.replace(/[\ud800-\udfff]/gu, "\ufffd");
const encode = (text: string) =>
  encodeURIComponent(mend(text).replace(/\r\n?|\n/g, "\r\n")).replace(/'/g, "%27");

/** As much of `text` as takes up to `room` characters in an address, up to the end of a word if one is near. */
function fit(text: string, room: number): string {
  let used = 0;
  let end = 0;
  for (const char of text) {
    used += encode(char).length;
    // Chinese and Thai have no spaces to go back to.
    if (used > room) return text.slice(0, end).replace(/\s\S{0,30}$/, "");
    end += char.length;
  }
  return text;
}

/** The address of a link that opens the visitor's mail program with everything in it. */
export function messageFormMail({ to, subject, facts, text, cut }: MessageFormMail): string {
  const about = facts.map(([label, value]) => `${label}: ${value}`).join("\n");
  const body = [about, text.trim()].filter(Boolean).join("\n\n");
  const make = (body: string) =>
    `mailto:${encode(to).replace(/%40/g, "@")}?subject=${encode(subject)}&body=${encode(body)}`;
  const all = make(body);
  if (all.length <= LONGEST) return all;
  const note = `\n\n${cut}`;
  return make(fit(body, LONGEST - make(note).length) + note);
}
