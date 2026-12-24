"use client";

import { useSyncExternalStore } from "react";

const subscribeToNothing = () => () => {};
const inBrowser = () => true;
const onServer = () => false;

/**
 * `false` on a server and while a server-rendered page wakes up, `true` from then on, for what only a
 * browser knows. A component that mounts later has `true` in its first render.
 *
 * Draw a placeholder of the same size while it is `false`, and only for the part that needs it:
 * round a whole app it would make the server send an empty page.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribeToNothing, inBrowser, onServer);
}
