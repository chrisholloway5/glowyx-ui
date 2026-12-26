/** The day of each version, which the changelog on the site shows and its feed needs. */

export const DAYS = "scripts/release/days.json";

/** The file with the day of one more version. A version that has one keeps it: a day may be put right by hand. */
export function withDay(text: string, version: string, today: Date): string {
  const days = JSON.parse(text) as Record<string, string>;
  days[version] ??= today.toISOString().slice(0, 10);
  return `${JSON.stringify(days, null, 2)}\n`;
}
