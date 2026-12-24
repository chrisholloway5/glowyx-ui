export interface MediaStore {
  /** Calls `onChange` whenever the answer changes, until the function it returns is called. */
  subscribe: (onChange: () => void) => () => void;
  matches: () => boolean;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

/** In development, says when a query can never match because the browser doesn't understand it. */
function warnIfUnreadable(query: string, media: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  const isTrue = (test: string) => window.matchMedia(test).matches;
  // What can't be read at all becomes "not all". A condition with a mistake in it keeps its text, but
  // then neither it nor its opposite is true. A stand-in for matchMedia in tests knows no "all".
  const unreadable = /^\s*not\s+all\s*$/i.test(query)
    ? false
    : media === "not all" ||
      (/^\s*\([^,]*$/.test(query) && !isTrue(query) && !isTrue(`not (${query})`) && isTrue("all"));
  if (unreadable) {
    console.warn(
      `Glowyx UI: this browser doesn't understand the media query "${query}", so it never matches.`,
    );
  }
}

/** Made once for each query and kept, or React would subscribe anew in every render. */
const stores = new Map<string, MediaStore>();

function createStore(query: string): MediaStore {
  const subscribers = new Set<{ onChange: () => void }>();
  let list: MediaQueryList | undefined;
  let checked = false;

  function open(): MediaQueryList | undefined {
    if (list || typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return list;
    }
    list = window.matchMedia(query);
    if (!checked) {
      checked = true;
      warnIfUnreadable(query, list.media);
    }
    return list;
  }

  function tellAll(): void {
    // A copy, as one subscriber may stop another or add a new one. Who was stopped isn't told.
    for (const subscriber of [...subscribers]) {
      if (subscribers.has(subscriber)) subscriber.onChange();
    }
  }

  return {
    subscribe(onChange) {
      const from = open();
      if (!from) return () => {};
      // An object of its own, so that one function may subscribe twice.
      const subscriber = { onChange };
      if (subscribers.size === 0) from.addEventListener("change", tellAll);
      subscribers.add(subscriber);
      return () => {
        if (!subscribers.delete(subscriber) || subscribers.size > 0) return;
        from.removeEventListener("change", tellAll);
        list = undefined;
      };
    },
    matches: () => open()?.matches ?? false,
  };
}

/**
 * One media query for any number of components: they share a single listener. The same query gives
 * the same object, ready for `useSyncExternalStore`. Without `matchMedia` it never matches.
 */
export function mediaStore(query: string): MediaStore {
  let store = stores.get(query);
  if (!store) {
    store = createStore(query);
    stores.set(query, store);
  }
  return store;
}
