"use client";

import { type ComponentType, useSyncExternalStore } from "react";

const Nothing = () => null;
const nothing = () => undefined;

/**
 * A part of a page that comes along when it is wanted, such as the colours of code. Until it is there `Waiting` stands in its
 * place, also for as long as there is no connection to fetch it with, and on the server.
 */
export function later<Props extends object>(
  fetchPart: () => Promise<ComponentType<Props>>,
  Waiting: ComponentType<Props> = Nothing,
) {
  let part: ComponentType<Props> | undefined;
  let isFetching = false;
  const listeners = new Set<() => void>();

  async function fetchIt() {
    if (part || isFetching) return;
    isFetching = true;
    while (!part && listeners.size > 0) {
      part = await fetchPart().catch(nothing);
      if (!part) await new Promise((goOn) => setTimeout(goOn, 2000));
    }
    isFetching = false;
    for (const tell of listeners) tell();
  }
  const listen = (tell: () => void) => {
    listeners.add(tell);
    void fetchIt();
    return () => void listeners.delete(tell);
  };

  return function Later(props: Props) {
    const Part = useSyncExternalStore(listen, () => part, nothing);
    return Part ? <Part {...props} /> : <Waiting {...props} />;
  };
}
