"use client";

import { useStore } from "../lib/use-store.js";

const subscribeNothing = () => () => {};

/** `locale`, or "en-US" until hydration ends and the visitor's own after it: server and browser agree. */
export function useFormatLocale(locale: Intl.LocalesArgument | undefined): Intl.LocalesArgument {
  const hydrated = useStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  return locale ?? (hydrated ? undefined : "en-US");
}
