/**
 * Who has which place in a call, and how many columns the places make. Plain sums, no React, so that
 * they can be tried without a page.
 * Kept free of "use client" so server components can call it.
 */

/** What the places depend on. */
export interface SeatPerson {
  id: string;
  speaking?: boolean | undefined;
  muted?: boolean | undefined;
  connection?: "good" | "poor" | "lost" | undefined;
  self?: boolean | undefined;
  screen?: unknown | undefined;
}

export interface SeatOptions {
  layout: "grid" | "speaker" | "strip";
  /** A person's id, or the key of a shared screen. */
  pinned: string | null;
  /** The most tiles, the one with the count among them. */
  max: number;
}

export interface CallSeats {
  /** The ids of the people who are shown. Each keeps the place it has. */
  seats: readonly string[];
  /** The keys of the shared screens, the latest first. */
  screens: readonly string[];
  /** The one that takes the large place: a person's id or the key of a screen. */
  large: string | null;
  /** How many people aren't shown. */
  hidden: number;
  /** Who has spoken, the latest last. */
  recent: readonly string[];
  /** Whom the speaker's place belongs to: it stays theirs until somebody else speaks. */
  speaker: string | null;
  pinned: string | null;
  /** Which of the two asked for the large place last. */
  wish: "pin" | "screen";
}

/** What a shared screen is called in the seats, and in `pinned`. */
export const screenKey = (id: string) => `${id}:screen`;

/** Whether somebody is heard. A microphone that is off may still tell the app of a voice. */
export const isSpeaking = ({ speaking, muted, connection }: SeatPerson) =>
  Boolean(speaking) && !muted && connection !== "lost";

/** One's own screen in the large place would show itself in itself, without an end. */
function largeOf(
  people: ReadonlyMap<string, SeatPerson>,
  { layout, pinned }: SeatOptions,
  { screens, speaker, wish }: Pick<CallSeats, "screens" | "speaker" | "wish">,
): string | null {
  if (layout === "strip") return null;
  const pin = pinned !== null && (people.has(pinned) || screens.includes(pinned)) ? pinned : null;
  const own = [...people.values()].filter((person) => person.self).map(({ id }) => screenKey(id));
  const screen = screens.find((key) => !own.includes(key)) ?? null;
  return (
    (wish === "pin" ? (pin ?? screen) : (screen ?? pin)) ?? (layout === "speaker" ? speaker : null)
  );
}

function speakerOf(everybody: readonly SeatPerson[], last: string | null): string | null {
  const others = everybody.filter((person) => !person.self);
  const before = others.find(({ id }) => id === last);
  // Two who speak at once would otherwise take the place from each other at every word.
  if (before && isSpeaking(before)) return before.id;
  return (others.find(isSpeaking) ?? before ?? others[0] ?? everybody[0])?.id ?? null;
}

/**
 * The places after a change, from those before it. The order never follows who speaks. When not
 * everybody can be shown, somebody who begins to speak takes the place of the one who has been silent
 * longest. It gives back `last` itself when nothing has changed.
 */
export function nextSeats(
  last: CallSeats | null,
  everybody: readonly SeatPerson[],
  options: SeatOptions,
): CallSeats {
  const { pinned, max } = options;
  const people = new Map(everybody.map((person) => [person.id, person]));
  const ids = [...people.keys()];

  const talking = ids.filter((id) => isSpeaking(people.get(id) as SeatPerson));
  const before = last?.recent ?? [];
  const recent = [
    ...before.filter((id) => people.has(id) && !talking.includes(id)),
    ...before.filter((id) => talking.includes(id)),
    ...talking.filter((id) => !before.includes(id)),
  ];

  const sharing = everybody.filter(({ screen }) => screen).map(({ id }) => screenKey(id));
  const started = sharing.filter((key) => !last?.screens.includes(key));
  const screens = [...started, ...(last?.screens ?? []).filter((key) => sharing.includes(key))];

  let wish = last?.wish ?? (pinned === null ? "screen" : "pin");
  const seenByOthers = started.some(
    (key) => !everybody.some((person) => person.self && screenKey(person.id) === key),
  );
  if (last && seenByOthers) wish = "screen";
  if (last && pinned !== last.pinned && pinned !== null) wish = "pin";

  const speaker = speakerOf(everybody, last?.speaker ?? null);
  const large = largeOf(people, options, { screens, speaker, wish });

  // A small screen takes a place like a person does; the large one stands apart.
  const small = screens.filter((key) => key !== large).length;
  const room =
    ids.length + small > max ? Math.min(ids.length, Math.max(1, max - small - 1)) : ids.length;

  const silence = (id: string) => recent.indexOf(id);
  /** How much somebody has to be seen: the large or pinned one, oneself, who speaks, the rest. */
  const weight = (id: string) => {
    // A pin counts in a strip too, and beside a shared screen that has the large place.
    if (id === large || id === pinned) return 3;
    if (people.get(id)?.self) return 2;
    return talking.includes(id) ? 1 : 0;
  };

  let seats: (string | null)[] = (last?.seats ?? []).map((id) => (people.has(id) ? id : null));
  /** Who waits for a place, the first in line first. Among equals the page's order holds. */
  const waiting = () =>
    ids
      .filter((id) => !seats.includes(id))
      .sort((a, b) => weight(b) - weight(a) || (last ? silence(b) - silence(a) : 0));
  /** Who gives up a place first: the one who has been silent longest, among equals the last. */
  const givesUp = () =>
    seats
      .filter((id) => id !== null)
      .reverse()
      .sort((a, b) => weight(a) - weight(b) || silence(a) - silence(b))[0];

  // A place that has become free goes to the next one, so that nobody else has to move.
  const free = seats.filter((id) => id === null).length;
  const taken = seats.length - free;
  const coming = waiting()
    .slice(0, Math.max(0, room - taken))
    .sort((a, b) => ids.indexOf(a) - ids.indexOf(b));
  seats = seats.map((id) => id ?? coming.shift() ?? null);
  seats = [...seats.filter((id) => id !== null), ...coming];
  while (seats.length > room) {
    const goes = givesUp();
    seats = seats.filter((id) => id !== goes);
  }
  for (const id of waiting()) {
    const goes = givesUp();
    if (goes === undefined || goes === null || weight(id) <= weight(goes)) break;
    seats = seats.map((seat) => (seat === goes ? id : seat));
  }

  const next: CallSeats = {
    seats: seats as string[],
    screens,
    large,
    hidden: ids.length - seats.length,
    recent,
    speaker,
    pinned,
    wish,
  };
  return last && JSON.stringify(last) === JSON.stringify(next) ? last : next;
}

/** The shapes a box is sorted into by its container query, each with a width to height in its middle. */
export const boxShapes = { tall: 0.6, square: 1, wide: 1.6, long: 2.8 } as const;

/** Between a camera's 16:9 and the upright picture of a phone. */
const TILE = 4 / 3;

/** The columns with which `count` tiles are as large as they can be in a box of that shape. */
export function columnsFor(count: number, shape: number): number {
  let best = 1;
  let widest = 0;
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns);
    const width = Math.min(1 / columns, TILE / rows / shape);
    if (width > widest + 0.001) {
      best = columns;
      widest = width;
    }
  }
  return best;
}
