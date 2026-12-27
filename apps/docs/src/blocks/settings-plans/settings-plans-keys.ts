import { useEffect, useRef } from "react";

interface Kept {
  /** What one had when they were sent. */
  of?: string;
  /** By the change they belong to. */
  keys?: Record<string, string>;
}

const nameOf = (keepAs: string) => `${keepAs}-open-changes`;

function read(keepAs: string | null): Kept {
  try {
    return JSON.parse((keepAs && sessionStorage.getItem(nameOf(keepAs))) || "{}") ?? {};
  } catch {
    // The browser forbids it: then a key lasts as long as the page.
    return {};
  }
}

function write(keepAs: string | null, of: string, keys: Record<string, string>) {
  if (!keepAs) return;
  try {
    if (Object.keys(keys).length === 0) sessionStorage.removeItem(nameOf(keepAs));
    else sessionStorage.setItem(nameOf(keepAs), JSON.stringify({ of, keys }));
  } catch {
    // As above.
  }
}

/** `randomUUID` is missing on a page without https. */
const newId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/**
 * Each change has a key for all of its tries, until your server has said yes or no to that change. With a
 * name to keep them as, also when the page is loaded again. `has` is what one has now.
 */
export function useKeys(keepAs: string | null, has: string) {
  const keys = useRef(new Map<string, string>());
  // Somebody who has something else by now knows how it ended: the same change is another one after that.
  useEffect(() => {
    if (read(keepAs).of !== has) write(keepAs, has, {});
  }, [keepAs, has]);

  /** What is kept for what one has now. */
  const kept = () => {
    const { of, keys } = read(keepAs);
    return (of === has && keys) || {};
  };
  return {
    /** Written before anything is sent, since the page may be gone a moment later. */
    begin: (change: string) => {
      const key = keys.current.get(change) ?? kept()[change] ?? newId();
      keys.current.set(change, key);
      write(keepAs, has, { ...kept(), [change]: key });
      return key;
    },
    end: (change: string) => {
      keys.current.delete(change);
      const open = kept();
      delete open[change];
      write(keepAs, has, open);
    },
    /** One went through, and all that was open was a change of what one had before. */
    clear: () => {
      keys.current.clear();
      write(keepAs, has, {});
    },
  };
}
