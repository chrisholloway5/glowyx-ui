import type { InviteTeam, labels as ourLabels } from "./invite-team-data";

type Words = Pick<typeof ourLabels, "notWhole" | "isMember" | "isInvited">;

/**
 * The addresses in what somebody pasted: a column of a table, a line out of a mail program such as
 * `Mara L. <mara@example.com>; "Berg, Ada" <ada@example.com>`, or a plain list. What is no address stays
 * as it was written, so that nobody misses it.
 */
export function addressesIn(pasted: string): string[] {
  return (
    pasted
      // A name before its address, with or without quotes.
      .replace(/"[^"\n]*"\s*(?=<)/g, "")
      .replace(/[^,;\n\t<>]*<\s*(?:mailto:)?([^<>\s]*)\s*>/gi, "$1,")
      .split(/[,;\n\r\t]+/)
      // Several with only a space between them. A name without an address stays in one piece.
      .flatMap((part) => ((part.match(/@/g)?.length ?? 0) > 1 ? part.trim().split(/\s+/) : [part]))
      .map(tidy)
      .filter(Boolean)
  );
}

/** One address, without what often sticks to it. */
export const tidy = (text: string) =>
  text
    .trim()
    .replace(/^mailto:/i, "")
    .replace(/^["'<(]+|["'>),;.]+$/g, "");

const isSame = (one: string, other: string) => one.toLowerCase() === other.toLowerCase();

/** Why no invitation can go to it, or `null`. What the server said last counts first. */
export function problemWith(
  address: string,
  team: Pick<InviteTeam, "members" | "invited">,
  refused: Readonly<Record<string, string>>,
  words: Words,
): string | null {
  if (refused[address] !== undefined) return refused[address];
  if (!/^[^\s@,;<>]+@[^\s@,;<>.]+(?:\.[^\s@,;<>.]+)+$/.test(address)) return words.notWhole;
  if (team.members.some((one) => isSame(one, address))) return words.isMember;
  if (team.invited.some((one) => isSame(one, address))) return words.isInvited;
  return null;
}
