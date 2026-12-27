import { useCallback, useEffect, useState } from "react";

export interface LookUp<T> {
  /** `undefined` while it is looked up, and `null` when nobody knows it. */
  found: T | null | undefined;
  /** What the page knows better by now, such as a table that was just given back. */
  setFound: (found: T) => void;
  /** Nothing answered. That says nothing about whether it is there, so don't call it unknown. */
  failed: boolean;
  retry: () => void;
}

/** Asks the server for what a code stands for. `find` has to stay the same function, so take one from lib/server.ts. */
export function useLookUp<T>(
  find: (code: string, signal: AbortSignal) => Promise<T | null>,
  code: string,
): LookUp<T> {
  const [found, setFound] = useState<T | null>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: another attempt asks the same once more
  useEffect(() => {
    const control = new AbortController();
    setFound(undefined);
    setFailed(false);
    find(code, control.signal).then(
      (answer) => !control.signal.aborted && setFound(answer),
      () => !control.signal.aborted && setFailed(true),
    );
    return () => control.abort();
  }, [find, code, attempt]);

  const retry = useCallback(() => setAttempt((last) => last + 1), []);
  return { found, setFound, failed, retry };
}
