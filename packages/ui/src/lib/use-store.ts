/**
 * What the hooks ask that know something only a browser knows. Only client components import them, so this has no
 * "use client" of its own.
 */
import { useEffect, useRef, useSyncExternalStore, version } from "react";

/**
 * React 18 forgets that it is taking over a server's page as soon as a component sets state while it renders: it
 * draws that one again at once, and asks for the browser's answer. What comes of it isn't what the server sent,
 * and stays wrong: a box is enabled that should be disabled. So the server's answer is kept until the page stands.
 *
 * The function that reads has to be a new one in each render. With the same one React 18 also forgets a later
 * change that it sees in a render that sets state, and then takes the way back for no change: a dialog that the
 * address has opened stays open after Back.
 */
const useStoreOfReact18: typeof useSyncExternalStore = (subscribe, get, getOnServer) => {
  type Answer = ReturnType<typeof get>;
  const first = useRef<{ answer: Answer } | null>(null);
  // Before the effect of the store itself, which then looks whether the browser says something else.
  useEffect(() => {
    first.current = null;
  }, []);
  return useSyncExternalStore(
    subscribe,
    () => (first.current ? first.current.answer : get()),
    getOnServer &&
      (() => {
        first.current ??= { answer: getOnServer() };
        return first.current.answer;
      }),
  );
};

/** `useSyncExternalStore`, for an answer that a server and a browser don't share. */
export const useStore = version.startsWith("18.") ? useStoreOfReact18 : useSyncExternalStore;
