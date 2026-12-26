import { articleDay, sortArticles, type Topic } from "glowyx-ui";
import type { Brief, MagazinePiece } from "./blog-magazine-data";

export interface ZoneChoice {
  lead: string | null;
  beside: readonly string[];
  opinions: readonly string[];
  topics: readonly Topic[];
  briefs: readonly Brief[];
  /** Whether another page has all briefs. Then a busy day doesn't make the column longer than its neighbours. */
  hasMoreBriefs?: boolean;
  timeZone?: string | undefined;
}

/** A band has a large piece and three titles, and a subject with one piece left has no band. */
const MOST = 4;
const LEAST = 2;
const MOST_BRIEFS = 8;

/** The time on the paper's clock, "14:20". "" for a date that has no time. */
export function clockOf(moment: string, timeZone = "UTC"): string {
  if (!/[T ]\d\d:\d\d/.test(moment)) return "";
  if (!/(?:Z|[+-]\d\d:?\d\d)$/i.test(moment)) return moment.slice(11, 16);
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(moment));
}

/** The newest first, by the minute on the paper's clock. Those of one minute stay as they came. */
export function newestFirst<T>(
  list: readonly T[],
  momentOf: (one: T) => string,
  timeZone?: string,
): T[] {
  return list
    .map((one) => {
      const moment = momentOf(one);
      return { one, at: `${articleDay(moment, { timeZone })} ${clockOf(moment, timeZone)}` };
    })
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
    .map(({ one }) => one);
}

/**
 * Gives each piece its one place. All zones take from the same list, in this order: the lead, what
 * belongs to it, the opinions, the briefs, and then the subjects. What has been taken is gone.
 */
export function zonesOf(pieces: readonly MagazinePiece[], choice: ZoneChoice) {
  const { timeZone } = choice;
  const sorted = sortArticles(pieces, "newest", { timeZone });
  const free = new Map(sorted.map((piece) => [piece.id, piece]));
  const take = (id: string) => {
    const piece = free.get(id);
    free.delete(id);
    return piece ? [piece] : [];
  };

  const chosen = choice.lead === null ? undefined : free.get(choice.lead);
  const onTop = chosen ?? sorted.find(({ id }) => !choice.opinions.includes(id)) ?? sorted[0];
  const [lead] = onTop ? take(onTop.id) : [];
  // They belong to the story that was chosen. Below another one they would be about something else.
  const beside = chosen ? choice.beside.flatMap(take) : [];
  const opinions = choice.opinions.flatMap(take);

  const shown = new Set([lead, ...beside, ...opinions].map((piece) => piece?.id));
  const once = new Map(choice.briefs.map((brief) => [brief.id, brief]));
  const briefs = newestFirst([...once.values()], ({ published }) => published, timeZone)
    .filter(({ id }) => !shown.has(id))
    .slice(0, choice.hasMoreBriefs ? MOST_BRIEFS : undefined);
  for (const { id } of briefs) free.delete(id);

  const bands = choice.topics.flatMap((topic) => {
    const own = [...free.values()].filter(({ topics }) => topics.some(({ id }) => id === topic.id));
    if (own.length < LEAST) return [];
    return [{ topic, pieces: own.slice(0, MOST).flatMap(({ id }) => take(id)) }];
  });
  return { lead, beside, opinions, briefs, bands };
}
