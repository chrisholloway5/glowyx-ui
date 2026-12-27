import { useStableCallback } from "glowyx-ui";
import { useEffect, useState } from "react";
import type { ListAnswer, ListQuery, Refused, ToolServer } from "./table-beside-data";

/** After so long, in milliseconds, the list says that it takes longer than usual. */
const SLOW = 6_000;
/** And after so long it gives up waiting. */
const PATIENCE = 30_000;
/** Whoever comes back to the window after so long gets the list anew: others have gone on working. */
const FRESH = 30_000;

/** A no that a server returns is as good as one that it throws: to take it for a yes would be a lie. */
export function heard<Answer>(answer: Answer | Refused, otherwise: string): Answer {
  if (typeof answer !== "object" || answer === null || !("ok" in answer)) return answer as Answer;
  if (answer.ok === false) throw new Error((answer as Refused).message || otherwise);
  return answer as Answer;
}

interface Settled {
  answer: ListAnswer | undefined;
  /** The question that was answered last, well or badly. */
  of: string;
  isFailed: boolean;
  /** When the rows came. Not known of those that a server sent along. */
  at: number | undefined;
}

/**
 * The page of the list that `query` asks for. What stood there stays until the next answer, and also when that
 * fails. An answer that comes too late, after another question, is dropped.
 *
 * If you use TanStack Query or SWR, take it in place of this file.
 */
export function useList(
  query: ListQuery,
  {
    find,
    first,
    revision,
  }: { find: ToolServer["find"]; first: ListAnswer | undefined; revision: number },
) {
  const [round, setRound] = useState(0);
  const wanted = JSON.stringify([query, revision, round]);
  const [settled, setSettled] = useState<Settled>({
    answer: first,
    of: first ? wanted : "",
    isFailed: false,
    at: undefined,
  });
  const [slow, setSlow] = useState("");
  const ask = useStableCallback((signal: AbortSignal) => find(query, { signal }));
  // By what it asks for, so that a press is seen at once and not only with the answer.
  const isLoading = settled.of !== wanted;

  useEffect(() => {
    if (!isLoading) return;
    const request = new AbortController();
    let isOver = false;
    const settle = (answer?: ListAnswer) => {
      if (isOver) return;
      isOver = true;
      setSettled((last) => ({
        answer: answer ?? last.answer,
        of: wanted,
        isFailed: !answer,
        at: answer ? Date.now() : last.at,
      }));
    };
    ask(request.signal).then(settle, () => settle());
    const isSlow = setTimeout(() => setSlow(wanted), SLOW);
    const isEnough = setTimeout(() => {
      settle();
      request.abort();
    }, PATIENCE);
    return () => {
      isOver = true;
      request.abort();
      clearTimeout(isSlow);
      clearTimeout(isEnough);
    };
  }, [wanted, isLoading, ask]);

  const reload = () => setRound((last) => last + 1);
  const returned = useStableCallback((away: number) => {
    if (!isLoading && (settled.isFailed || away > FRESH)) reload();
  });
  useEffect(() => {
    let left = Date.now();
    const leave = () => {
      left = Date.now();
    };
    const enter = () => returned(Date.now() - left);
    const connect = () => returned(0);
    window.addEventListener("blur", leave);
    window.addEventListener("focus", enter);
    window.addEventListener("online", connect);
    return () => {
      window.removeEventListener("blur", leave);
      window.removeEventListener("focus", enter);
      window.removeEventListener("online", connect);
    };
  }, [returned]);

  return {
    ...settled,
    isFailed: settled.isFailed && !isLoading,
    isLoading,
    isSlow: isLoading && slow === wanted,
    reload,
  };
}
