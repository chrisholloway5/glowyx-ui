import { useEffect, useState } from "react";
import { addressOf } from "@/content/pages";
import type { ShelfProduct } from "./prices";

/**
 * The goods of a wall. Up to `inThePage` of them come with the page; of a longer one only the first do, and the rest is
 * fetched once the page is there.
 */
export function useList(sent: readonly ShelfProduct[], total: number, file: string) {
  const [all, setAll] = useState<readonly ShelfProduct[]>();
  const [failed, setFailed] = useState(false);
  const [turn, setTurn] = useState(0);
  const isPart = sent.length < total;

  // biome-ignore lint/correctness/useExhaustiveDependencies: another turn asks the same once more
  useEffect(() => {
    if (!isPart) return;
    const control = new AbortController();
    setFailed(false);
    fetch(addressOf(`/lists/${file}.json`), { signal: control.signal })
      .then((answer) => {
        if (!answer.ok) throw new Error(`The list answers ${answer.status}`);
        return answer.json() as Promise<readonly ShelfProduct[]>;
      })
      .then(setAll)
      .catch(() => !control.signal.aborted && setFailed(true));
    return () => control.abort();
  }, [isPart, file, turn]);

  return { products: all ?? sent, failed, again: () => setTurn((last) => last + 1) };
}
