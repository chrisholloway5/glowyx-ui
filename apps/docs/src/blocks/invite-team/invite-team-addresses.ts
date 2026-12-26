import type { labels as ourLabels } from "./invite-team-data";

/** Marks that nobody sees. They stick to what is copied out of a web page or a chat. */
const unseen = /[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;

/** What an Asian keyboard writes for them. */
const wide: Readonly<Record<string, string>> = { "，": ",", "、": ",", "；": ";", "＠": "@" };

const sticks = "\"'“”‘’«»<>()[],;:.";

/** One word without what often sticks to it: a full stop, brackets, quotes, the start of a link. */
function clean(word: string): string {
  const text = word.trim().replace(/^mailto:/i, "");
  let start = 0;
  let end = text.length;
  while (start < end && sticks.includes(text.charAt(start))) start += 1;
  while (end > start && sticks.includes(text.charAt(end - 1))) end -= 1;
  // The subject of a link. Before the "@" a question mark may be a part of the address.
  return text.slice(start, end).replace(/^([^@]*@[^?]*)\?.*$/, "$1");
}

const isWhole = (address: string) => /^[^\s@,;<>]+@[^\s@,;<>.]+(?:\.[^\s@,;<>.]+)+$/.test(address);

/** What stands between two separators: an address, a name before one, or several with spaces. */
function inPart(part: string): string[] {
  const found = part
    .split(/\s+/)
    .filter((word) => word.includes("@"))
    .map(clean);
  const [first = ""] = found;
  return found.length > 1 || isWhole(first) ? found : [clean(part)];
}

/** Such as `Mara L. <mara@example.com>, theo@example.com`. A name may have a comma: `Berg, Ada <…>`. */
function inLine(line: string): string[] {
  if (!line.includes("<")) return line.split(",").flatMap(inPart);
  return line.split(">").flatMap((piece) => {
    const at = piece.lastIndexOf("<");
    if (at < 0) return piece.split(",").flatMap(inPart);
    // The last part before the bracket is the name, also where that is written like an address.
    const before = piece.slice(0, at).split(",").slice(0, -1);
    return [...before.filter((part) => part.includes("@")).flatMap(inPart), clean(piece.slice(at))];
  });
}

/** A row out of a table: its names and towns don't become addresses, unless it has none. */
function inRow(row: string): string[] {
  const cells = row.split("\t");
  const full = cells.filter((cell) => cell.includes("@"));
  return cells.length > 1 && full.length === 0
    ? [cells.filter((cell) => cell.trim()).join(" ")]
    : (cells.length > 1 ? full : cells).flatMap((cell) => cell.split(";")).flatMap(inLine);
}

/**
 * The addresses in what somebody pasted: a table with or without names, a line out of a mail program, a
 * plain list, a sentence. Where there is no address it stays as it was written, so that nobody misses it.
 */
export function addressesIn(pasted: string): string[] {
  const found = pasted
    .replace(unseen, "")
    .replace(/[，、；＠]/g, (sign) => wide[sign] ?? sign)
    // A name in quotes may have every separator in it.
    .replace(/"[^"\n]*"[ \t]*</g, "<")
    .split(/[\n\r]+/)
    .flatMap(inRow)
    .filter(Boolean);
  // The last of two that are the same goes, whatever the case of the letters.
  const first = new Map<string, string>();
  for (const one of found) if (!first.has(one.toLowerCase())) first.set(one.toLowerCase(), one);
  return [...first.values()];
}

/** One address as somebody types it, perhaps with a name before it. */
export function tidy(text: string): string {
  const found = addressesIn(text);
  return found.length === 1 ? (found[0] as string) : clean(text);
}

interface Known {
  members: readonly string[];
  invited: readonly string[];
  /** Why the server sent one back, by its address. */
  refused: Readonly<Record<string, string>>;
}

const lower = (all: readonly string[]) => new Set(all.map((one) => one.toLowerCase()));

/** Looks an address up: why no invitation can go to it, or `null`. Made once for many of them. */
export function checkerOf(
  { members, invited, refused }: Known,
  words: Pick<typeof ourLabels, "notWhole" | "isMember" | "isInvited">,
) {
  const isMember = lower(members);
  const isInvited = lower(invited);
  const sentBack = new Map(Object.entries(refused).map(([one, why]) => [one.toLowerCase(), why]));
  return (address: string): string | null => {
    const one = address.toLowerCase();
    if (!isWhole(address)) return words.notWhole;
    if (isMember.has(one)) return words.isMember;
    if (isInvited.has(one)) return words.isInvited;
    return sentBack.get(one) ?? null;
  };
}
