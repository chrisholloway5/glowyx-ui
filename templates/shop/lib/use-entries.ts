import { useCallback, useState } from "react";
import { addressOf } from "@/content/pages";
import type { Entry } from "./find";

let asked: Promise<readonly Entry[]> | undefined;

/** One request for all fields on the page. After one that failed, the next try asks again. */
export const askEntries = (): Promise<readonly Entry[]> => {
  asked ??= fetch(addressOf("/lists/find.json")).then((answer) => {
    if (!answer.ok) throw new Error(`The list answers ${answer.status}`);
    return answer.json() as Promise<readonly Entry[]>;
  });
  asked.catch(() => {
    asked = undefined;
  });
  return asked;
};

/** The names and other words of all goods. `load` fetches them: call it when somebody is about to search. */
export function useEntries() {
  const [state, setState] = useState<{
    entries?: readonly Entry[];
    status: "idle" | "loading" | "failed" | "ready";
  }>({ status: "idle" });
  const load = useCallback(() => {
    setState((last) => (last.status === "ready" ? last : { status: "loading" }));
    askEntries().then(
      (entries) => setState({ entries, status: "ready" }),
      () => setState({ status: "failed" }),
    );
  }, []);
  return { ...state, load };
}
