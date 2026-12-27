import { useHydrated, useStableCallback } from "glowyx-ui";
import { type RefObject, useEffect, useState } from "react";

/** After so long, in milliseconds, it stops waiting. */
const PATIENCE = 30_000;

/** Gives up waiting for an answer that doesn't come. */
export function inTime<T>(answer: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TypeError("No answer")), PATIENCE);
  });
  return Promise.race([answer, late]).finally(() => clearTimeout(timer));
}

/** Whoever comes back to the window after so long, in milliseconds, hears whether the report was made anew. */
const FRESH = 30_000;

/** Calls `onReturn` when somebody comes back to the window after a while, or the network does. */
export function useReturn(onReturn: () => void) {
  const returned = useStableCallback(onReturn);
  useEffect(() => {
    let left = Date.now();
    const leave = () => {
      left = Date.now();
    };
    const enter = () => {
      if (Date.now() - left > FRESH) returned();
    };
    window.addEventListener("blur", leave);
    window.addEventListener("focus", enter);
    window.addEventListener("online", returned);
    return () => {
      window.removeEventListener("blur", leave);
      window.removeEventListener("focus", enter);
      window.removeEventListener("online", returned);
    };
  }, [returned]);
}

export interface Loaded<T> {
  /** What is known under this key. It stays while it is loaded again, and also when that fails. */
  value: T | undefined;
  isLoading: boolean;
  isFailed: boolean;
  reload: () => void;
}

/**
 * Loads what belongs to `key`, and nothing while that is null. With another key the old value is gone at once, and an
 * answer for the old one is dropped, in whatever order they come.
 *
 * If you use TanStack Query or SWR, take it in place of this file.
 */
export function useLoaded<T>(
  key: string | null,
  load: (signal: AbortSignal) => Promise<T>,
  first?: T,
): Loaded<T> {
  const [round, setRound] = useState(0);
  const [settled, setSettled] = useState<{
    key: string | null;
    round: number;
    value: T | undefined;
    isFailed: boolean;
  }>({ key: first === undefined ? null : key, round: 0, value: first, isFailed: false });
  const ask = useStableCallback(load);
  // By what it asks for, so that a press is seen at once and not only with the answer.
  const isLoading = key !== null && (settled.key !== key || settled.round !== round);

  useEffect(() => {
    if (!isLoading) return;
    const request = new AbortController();
    let isOver = false;
    inTime(ask(request.signal)).then(
      (value) => {
        if (!isOver) setSettled({ key, round, value, isFailed: false });
      },
      () => {
        if (isOver) return;
        setSettled((last) => ({
          key,
          round,
          value: last.key === key ? last.value : undefined,
          isFailed: true,
        }));
      },
    );
    return () => {
      isOver = true;
      request.abort();
    };
  }, [key, round, isLoading, ask]);

  return {
    value: settled.key === key ? settled.value : undefined,
    isLoading,
    isFailed: settled.isFailed && settled.key === key && !isLoading,
    reload: () => setRound((last) => last + 1),
  };
}

/** The address of the page with one name set in its query, and without a place on the page. */
export function addressWith(name: string, value: string): string {
  const url = new URL(window.location.href);
  url.searchParams.set(name, value);
  url.hash = "";
  return url.href;
}

/** The same for what is drawn. It is empty on the server, and until the server's page has been taken over. */
export const usePageAddress = (name: string, value: string) => {
  const isAwake = useHydrated();
  return isAwake ? addressWith(name, value) : "";
};

/**
 * Prints in the light colours, also at night and with the browser's own command: it leaves the dark ground off the
 * paper, and not the pale words.
 */
export function useLightPaper(paper: RefObject<HTMLElement | null>) {
  useEffect(() => {
    let undo: (() => void) | undefined;
    const before = () => {
      const night = paper.current?.closest<HTMLElement>(".dark");
      if (!night) return;
      const { colorScheme } = night.style;
      night.classList.remove("dark");
      night.style.colorScheme = "light";
      undo = () => {
        night.classList.add("dark");
        night.style.colorScheme = colorScheme;
      };
    };
    const after = () => {
      undo?.();
      undo = undefined;
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      after();
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, [paper]);
}
