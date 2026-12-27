import { useCallback, useEffect, useMemo, useState } from "react";
import type { CountryCode } from "@/content/shop";
import type { Live } from "./prices";
import { askGoods } from "./server";

export interface LiveGoods {
  /** By the number of the kind. `undefined` until the first answer, and then the last one there was. */
  live: Readonly<Record<string, Live>> | undefined;
  /** Nothing answered. What the page shows is as old as the page, so say so where it matters. */
  failed: boolean;
  asking: boolean;
  ask: () => void;
}

/**
 * Asks the server what goods cost and how many there are: when the page opens, when the country changes, and when
 * somebody comes back to a tab that they left lying.
 */
export function useLive(ids: readonly string[], country: CountryCode, wanted = true): LiveGoods {
  const [answer, setAnswer] = useState<{ country: CountryCode; live: Record<string, Live> }>();
  const [state, setState] = useState<"asking" | "failed" | "there">("there");
  const [turn, setTurn] = useState(0);
  const key = useMemo(() => [...new Set(ids)].sort().join(), [ids]);
  const ask = useCallback(() => setTurn((last) => last + 1), []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: another turn asks the same once more
  useEffect(() => {
    if (!key || !wanted) return;
    const control = new AbortController();
    setState("asking");
    askGoods(key.split(","), country, control.signal).then(
      (live) => {
        if (control.signal.aborted) return;
        setAnswer({ country, live });
        setState("there");
      },
      () => !control.signal.aborted && setState("failed"),
    );
    return () => control.abort();
  }, [key, country, wanted, turn]);

  useEffect(() => {
    const again = () => document.visibilityState === "visible" && ask();
    document.addEventListener("visibilitychange", again);
    return () => document.removeEventListener("visibilitychange", again);
  }, [ask]);

  return {
    // Prices in the money of the country before are no answer.
    live: answer?.country === country ? answer.live : undefined,
    failed: state === "failed",
    asking: state === "asking",
    ask,
  };
}
