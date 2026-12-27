import { useRef } from "react";

type Ids = Record<string, string>;

const nameOf = (keepAs: string) => `${keepAs}-open-requests`;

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

/** `randomUUID` is missing on a page without https. */
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/**
 * Each request has an id for all of its tries, also when the page is loaded again in between, until your server
 * has said something to that request. Kept are the id and which table it is about, and nothing of who asks.
 */
export function useOpenRequests(keepAs: string | null) {
  const ids = useRef<Ids>({});
  return {
    /** Written before anything is sent, since the page may be gone a moment later. */
    begin: (what: string) => {
      const kept = read(keepAs);
      const id = ids.current[what] ?? kept[what] ?? newId();
      ids.current[what] = id;
      write(keepAs, { ...kept, [what]: id });
      return id;
    },
    /** Your server has answered: the same table is another request from now on. */
    end: (what: string) => {
      const kept = read(keepAs);
      delete ids.current[what];
      delete kept[what];
      write(keepAs, kept);
    },
  };
}
