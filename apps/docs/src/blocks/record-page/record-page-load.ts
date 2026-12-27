import { useStableCallback } from "glowyx-ui";
import { useEffect, useState } from "react";
import type { Refused } from "./record-page-data";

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

/** Waits for what a part shows and for the file that draws it, and hands that on before the part is there. */
export async function both<T, File>(
  answer: Promise<T>,
  file: Promise<File>,
  onFile: (file: File) => void,
): Promise<T> {
  const [value, drawing] = await Promise.all([answer, file]);
  onFile(drawing);
  return value;
}

/** A no that a server returns is as good as one that it throws: to take it for a yes would be a lie. */
export function heard<Answer>(answer: Answer | Refused, otherwise: string): Answer {
  if (typeof answer !== "object" || answer === null || !("ok" in answer)) return answer as Answer;
  if (answer.ok === false) throw new Error((answer as Refused).message || otherwise);
  return answer as Answer;
}

/** The message of an error that your server gave a reason for, and not of one that the network has. */
export const ownWords = (error: unknown): string | undefined =>
  error instanceof Error && error.name === "Error" ? error.message || undefined : undefined;

/** Whoever comes back to the window after so long, in milliseconds, sees what others have done meanwhile. */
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
  /** What is known. It stays while it is loaded again, and also when that fails. */
  value: T | undefined;
  isLoading: boolean;
  isFailed: boolean;
  reload: () => void;
}

/**
 * Loads one part of the page as soon as somebody wants it, by itself: when it fails, the others stand there all the
 * same. An answer that comes too late is dropped.
 *
 * If you use TanStack Query or SWR, take it in place of this file.
 */
export function useLoaded<T>(
  load: (signal: AbortSignal) => Promise<T>,
  {
    first,
    isWanted = true,
    revision = 0,
  }: { first?: T; isWanted?: boolean; revision?: number } = {},
): Loaded<T> {
  const [round, setRound] = useState(0);
  const wanted = `${revision}/${round}`;
  const [settled, setSettled] = useState({
    value: first,
    of: first === undefined ? "" : wanted,
    isFailed: false,
  });
  const ask = useStableCallback(load);
  // By what it asks for, so that a press is seen at once and not only with the answer.
  const isLoading = settled.of !== wanted;

  useEffect(() => {
    if (!isLoading || !isWanted) return;
    const request = new AbortController();
    let isOver = false;
    inTime(ask(request.signal)).then(
      (value) => {
        if (!isOver) setSettled({ value, of: wanted, isFailed: false });
      },
      () => {
        if (!isOver) setSettled(({ value }) => ({ value, of: wanted, isFailed: true }));
      },
    );
    return () => {
      isOver = true;
      request.abort();
    };
  }, [wanted, isLoading, isWanted, ask]);

  return {
    value: settled.value,
    isLoading,
    isFailed: settled.isFailed && !isLoading,
    reload: () => setRound((last) => last + 1),
  };
}
