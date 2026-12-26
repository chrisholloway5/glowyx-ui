import type { Act, DataOf, InputOf, Refusal } from "@/lib/acts";
import type { Caller } from "@/server/caller";
import { Refused } from "./common";
import { type Database, keep, open } from "./database";

let last: Promise<unknown> = Promise.resolve();

/** One act after the other, also from two tabs, as a database would do it. */
function inTurn<Result>(run: () => Promise<Result>): Promise<Result> {
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request("sample-database", run) as Promise<Result>;
  }
  const mine = last.then(run, run);
  last = mine.catch(() => undefined);
  return mine;
}

/** Makes an act of a function that reads and changes the sample. What it throws as Refused is its no. */
export function act<Name extends Act>(
  run: (data: Database, input: InputOf<Name>, caller: Caller) => Promise<DataOf<Name>>,
) {
  return (
    input: InputOf<Name>,
    caller: Caller,
  ): Promise<{ ok: true; data: DataOf<Name> } | Refusal> =>
    inTurn(async () => {
      const data = await open();
      try {
        return { ok: true as const, data: await run(data, input, caller) };
      } catch (error) {
        if (error instanceof Refused) return { ok: false as const, ...error.answer };
        throw error;
      } finally {
        keep(data);
      }
    });
}
