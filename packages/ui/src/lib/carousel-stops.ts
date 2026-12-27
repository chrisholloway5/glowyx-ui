/**
 * Where the slides of a Carousel come to rest, and which one is next. Only numbers, in px along the way
 * the slides go: 0 is the start, also from right to left.
 * Kept free of "use client" so any module can import it.
 */

/** A slide, from where the first one stands at the start. */
export interface CarouselSpot {
  start: number;
  size: number;
}

/** The room in which slides are seen, and how far it scrolls. */
export interface CarouselRoom {
  room: number;
  max: number;
}

/** The browser rounds what it scrolls to, and a zoomed page stops a fraction of a pixel short. */
export const CAROUSEL_SLACK = 1;

/** How far it is scrolled when each slide is in its place. The last ones may never get to the edge. */
export function restsOf(
  spots: readonly CarouselSpot[],
  { room, max }: CarouselRoom,
  align: "start" | "center" = "start",
): number[] {
  return spots.map(({ start, size }) =>
    Math.min(max, Math.max(0, align === "center" ? start - (room - size) / 2 : start)),
  );
}

/**
 * The slides at which it stops, one step after the other: the first, those that are `perMove` further on,
 * and the first one that stands at the end. A page is all that is wholly in view. One stop means that all
 * of them fit.
 */
export function stopsOf(
  spots: readonly CarouselSpot[],
  rests: readonly number[],
  { room, max }: CarouselRoom,
  perMove: number | "page" = 1,
): number[] {
  const end = rests.findIndex((rest) => rest >= max - CAROUSEL_SLACK);
  // None gets there when the last one is larger than the room.
  const last = end < 0 ? rests.length - 1 : end;
  const step = Math.max(1, Math.floor(Number(perMove)) || 1);
  const stops = [0];
  let from = 0;
  while (from < last) {
    const rest = rests[from] ?? 0;
    const isWhole = ({ start, size }: CarouselSpot) => start + size <= rest + room + CAROUSEL_SLACK;
    let next = from + step;
    if (perMove === "page") while (next < last && isWhole(spots[next] as CarouselSpot)) next += 1;
    // Two that stand at the same place are one stop.
    while (next < last && (rests[next] ?? 0) <= rest + CAROUSEL_SLACK) next += 1;
    from = Math.min(last, next);
    stops.push(from);
  }
  return stops;
}

/** The slide whose place is nearest. `held` stays for as long as it is in its own. */
export function slideAt(rests: readonly number[], at: number, held: number): number {
  const away = rests.map((rest) => Math.abs(rest - at));
  if ((away[held] ?? Number.POSITIVE_INFINITY) <= CAROUSEL_SLACK) return held;
  // A hair doesn't count, or of two at the same place the second might win.
  const least = Math.min(...away);
  return Math.max(
    0,
    away.findIndex((each) => each <= least + 0.01),
  );
}

/** The stop after a slide, or before it. At an end there is none, unless it goes round. */
export function stepFrom(
  stops: readonly number[],
  slide: number,
  way: 1 | -1,
  loop = false,
): number | undefined {
  const [first = 0, last = 0] = [stops[0], stops.at(-1)];
  // Slides after the last stop stand where that one does.
  const from = Math.min(slide, last);
  if (way > 0) return stops.find((stop) => stop > from) ?? (loop ? first : undefined);
  return stops.filter((stop) => stop < from).at(-1) ?? (loop ? last : undefined);
}

/** Which of the stops a slide belongs to, counted from 0. */
export const stopOf = (stops: readonly number[], slide: number): number =>
  Math.max(0, stops.filter((stop) => stop <= slide).length - 1);
