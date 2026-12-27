import { useEffect, useState } from "react";
import { allChats, useHeads } from "./chats";
import { findIn, type Hit } from "./find";

/** Looks for words in all conversations as somebody types. `undefined` until there is an answer, or nothing to find. */
export function useFind(query: string): Hit[] | undefined {
  const { heads } = useHeads();
  const [found, setFound] = useState<{ query: string; hits: Hit[] }>();
  const words = query.trim();

  // biome-ignore lint/correctness/useExhaustiveDependencies: another list of conversations has other hits
  useEffect(() => {
    if (!words) return;
    let isLate = false;
    const timer = setTimeout(async () => {
      const chats = await allChats();
      if (!isLate) setFound({ query: words, hits: findIn(chats, words) });
    }, 80);
    return () => {
      isLate = true;
      clearTimeout(timer);
    };
  }, [words, heads]);

  return words ? found?.hits : undefined;
}
