import { articleDay, sortArticles, type Topic } from "glowyx-ui";
import type { Brief, MagazinePiece } from "./blog-magazine-data";

export interface ZoneChoice {
  lead: string | null;
  beside: readonly string[];
  opinions: readonly string[];
  topics: readonly Topic[];
  briefs: readonly Brief[];
  timeZone?: string | undefined;
}

/** A band has a large piece and three titles, and a subject with one piece left has no band. */
const MOST = 4;
const LEAST = 2;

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

  const kept = new Set([...choice.beside, ...choice.opinions]);
  const newest = sorted.find(({ id }) => !kept.has(id)) ?? sorted[0];
  const [lead] = [choice.lead, newest?.id].flatMap((id) => (id ? take(id) : []));
  const beside = choice.beside.flatMap(take);
  const opinions = choice.opinions.flatMap(take);

  const shown = new Set([lead, ...beside, ...opinions].map((piece) => piece?.id));
  const at = ({ published }: Brief) =>
    `${articleDay(published, { timeZone })} ${clockOf(published, timeZone)}`;
  const briefs = choice.briefs
    .filter(({ id }) => !shown.has(id))
    .sort((a, b) => (at(a) < at(b) ? 1 : at(a) > at(b) ? -1 : 0));
  for (const { id } of briefs) free.delete(id);

  const bands = choice.topics.flatMap((topic) => {
    const own = [...free.values()].filter(({ topics }) => topics.some(({ id }) => id === topic.id));
    if (own.length < LEAST) return [];
    return [{ topic, pieces: own.slice(0, MOST).flatMap(({ id }) => take(id)) }];
  });
  return { lead, beside, opinions, briefs, bands };
}
