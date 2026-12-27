type Ids = Record<string, string>;

const nameOf = (keepAs: string) => `${keepAs}-open-bookings`;

function read(keepAs: string | null): Ids {
  try {
    return JSON.parse((keepAs && sessionStorage.getItem(nameOf(keepAs))) || "{}") ?? {};
  } catch {
    // The browser forbids it: then an id lasts as long as the page.
    return {};
  }
}

function write(keepAs: string | null, ids: Ids) {
  if (!keepAs) return;
  try {
    if (Object.keys(ids).length > 0) sessionStorage.setItem(nameOf(keepAs), JSON.stringify(ids));
    else sessionStorage.removeItem(nameOf(keepAs));
  } catch {
    // As above.
  }
}

/**
 * The bookings that got no answer yet, also when the page is loaded again: a second try then has the same id,
 * and your app sees that it has the booking. Kept are the time and the id, and nothing of who comes.
 */
export const openBookings = (keepAs: string | null) => ({
  /** The id of a booking for this time that was sent and got no answer. */
  find: (time: number): string | undefined => read(keepAs)[time],
  /** Written before anything is sent, since the page may be gone a moment later. */
  begin: (time: number, id: string) => write(keepAs, { ...read(keepAs), [time]: id }),
  /** Your app has answered. */
  end: (time: number) => {
    const ids = read(keepAs);
    delete ids[time];
    write(keepAs, ids);
  },
});
