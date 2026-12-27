interface Open {
  id: string;
  /** Up to when the same order is taken for a second try. */
  until: number;
}
type All = Record<string, Open>;

/** Whoever orders the same again after so long is hungry again. */
const AN_HOUR = 60 * 60_000;

const nameOf = (keepAs: string) => `${keepAs}-open-orders`;

function read(keepAs: string | null): All {
  try {
    const all: All = JSON.parse((keepAs && sessionStorage.getItem(nameOf(keepAs))) || "{}") ?? {};
    return Object.fromEntries(Object.entries(all).filter(([, { until }]) => until > Date.now()));
  } catch {
    // The browser forbids it: then an id lasts as long as the page.
    return {};
  }
}

function write(keepAs: string | null, all: All) {
  if (!keepAs) return;
  try {
    if (Object.keys(all).length > 0) sessionStorage.setItem(nameOf(keepAs), JSON.stringify(all));
    else sessionStorage.removeItem(nameOf(keepAs));
  } catch {
    // As above.
  }
}

/** A short text for an order, which is another one for another order, and out of which nobody reads an address. */
function signOf(order: object) {
  let sign = 2166136261;
  for (const letter of JSON.stringify(order)) {
    sign = Math.imul(sign ^ (letter.codePointAt(0) ?? 0), 16777619) >>> 0;
  }
  return sign.toString(36);
}

/** `randomUUID` is missing on a page without https. */
const newId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/**
 * The orders that got no answer yet, also when the page is loaded again: the same order then has the same id,
 * and your kitchen sees that it has it. Nothing that somebody has ordered or written is kept.
 */
export const openOrders = (keepAs: string | null) => ({
  /** Written before anything is sent, since the page may be gone a moment later. */
  begin: (order: object) => {
    const all = read(keepAs);
    const sign = signOf(order);
    const open = all[sign] ?? { id: newId(), until: Date.now() + AN_HOUR };
    write(keepAs, { ...all, [sign]: open });
    return open.id;
  },
  /** The kitchen has answered. */
  end: (id: string) => {
    const others = Object.entries(read(keepAs)).filter(([, open]) => open.id !== id);
    write(keepAs, Object.fromEntries(others));
  },
});
