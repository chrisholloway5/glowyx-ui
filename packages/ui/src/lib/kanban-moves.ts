/*
 * What the cards of a Kanban and their moves are, and the step that puts a move into the list. Kept free of "use client",
 * so that a server can make the same move in its own list.
 */

/** What a Kanban has to know of a card. Yours has more fields. */
export interface KanbanCardData {
  id: string;
  /** The id of the column that it is in. */
  column: string;
  /** The id of its lane, on a board with lanes. */
  lane?: string | undefined;
}

/** Where a card is on the board. */
export interface KanbanPlace {
  /** The id of the column. */
  column: string;
  /** The id of the lane, on a board with lanes. */
  lane?: string | undefined;
  /** The place in that column and lane, from 0, counted without the card itself. */
  index: number;
  /** The id of the card right above, or `null` at the top. It holds where a board shows only some of all cards, too. */
  after?: string | null | undefined;
}

/** A card that went from one place to another. The two places swapped take it back. */
export interface KanbanMove<Card extends KanbanCardData = KanbanCardData> {
  card: Card;
  from: KanbanPlace;
  to: KanbanPlace;
}

/**
 * The cards after a move, in a new list: the card has its new column and lane, and stands below the card that `after`
 * names. Without that one it goes by `index`.
 */
export function moveCard<Card extends KanbanCardData>(
  cards: readonly Card[],
  { card: { id }, to }: { card: { id: string }; to: KanbanPlace },
): Card[] {
  const card = cards.find((one) => one.id === id);
  if (!card) return [...cards];
  const rest = cards.filter((one) => one.id !== id);
  const { column, lane, index, after } = to;
  /** Where the others of its new column and lane are in the list. */
  const places = rest.flatMap((one, at) =>
    one.column === column && (lane === undefined || one.lane === lane) ? [at] : [],
  );
  const above = places.find((at) => rest[at]?.id === after);
  const below = places[after === null ? 0 : Math.max(0, index)];
  const last = places.at(-1) ?? rest.length - 1;
  const at = above === undefined ? (below ?? last + 1) : above + 1;
  const moved = { ...card, column, ...(lane !== undefined && { lane }) };
  return [...rest.slice(0, at), moved, ...rest.slice(at)];
}
