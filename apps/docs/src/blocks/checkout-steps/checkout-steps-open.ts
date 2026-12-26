import { useCallback, useEffect, useRef, useState } from "react";

const nameOf = (key: string) => `${key}-open-order`;

function read(key: string | undefined) {
  try {
    return (key && sessionStorage.getItem(nameOf(key))) || undefined;
  } catch {
    // The browser forbids it: then the id lasts as long as the page.
    return undefined;
  }
}

function write(key: string | undefined, id: string | undefined) {
  if (!key) return;
  try {
    if (id) sessionStorage.setItem(nameOf(key), id);
    else sessionStorage.removeItem(nameOf(key));
  } catch {
    // As above.
  }
}

/**
 * Remembers the order that has no answer yet, also when the page is loaded again: a second try then has the
 * same id, and your server sees that it has the order. Nothing but the id is kept.
 */
export function useOpenOrder(key: string | undefined) {
  const id = useRef<string | undefined>(undefined);
  /** One that was open when the page was loaded. */
  const [found, setFound] = useState<string>();
  useEffect(() => {
    id.current = read(key);
    // eslint-disable-next-line -- only an effect can read the browser's store
    setFound(id.current);
  }, [key]);

  /** Written before anything is sent, since the page may be gone a moment later. */
  const begin = useCallback(
    (fresh: string) => {
      id.current ??= fresh;
      write(key, id.current);
      return id.current;
    },
    [key],
  );
  /** Your server has answered: the next order is another one. */
  const end = useCallback(() => {
    id.current = undefined;
    write(key, undefined);
    setFound(undefined);
  }, [key]);
  /** The one that is on its way, or whose answer is missing. */
  const now = useCallback(() => id.current, []);
  return { found, begin, end, now };
}
