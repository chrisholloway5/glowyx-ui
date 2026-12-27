import type { Act, DataOf, InputOf, Refusal } from "@/lib/acts";
import type { Caller, Service } from "@/server/caller";
import { Refused } from "./common";
import { type Database, keep, open } from "./database";
import { deliver } from "./post";

let last: Promise<unknown> = Promise.resolve();

/** One act after the other, also from two tabs, as a database would do it. */
export function inTurn<Result>(run: () => Promise<Result>): Promise<Result> {
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request("sample-database", run) as Promise<Result>;
  }
  const mine = last.then(run, run);
  last = mine.catch(() => undefined);
  return mine;
}

/** What each act does with the sample. It gives what was asked for, or throws `Refused` to say no. */
type Doings<Acts> = {
  [Name in keyof Acts & Act]: (
    data: Database,
    input: InputOf<Name>,
    caller: Caller,
  ) => Promise<DataOf<Name>>;
};
type Doing = (data: Database, input: unknown, caller: Caller) => Promise<unknown>;

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));
const fits = (names: string | undefined, act: string) =>
  names === "*" || (names?.split(" ").includes(act) ?? false);

export function served<Acts>(doings: Doings<Acts>): Service<Acts> {
  const acts = Object.entries<Doing>(doings as Record<string, Doing>).map(([name, run]) => {
    const once = (input: unknown, caller: Caller): Promise<{ ok: true; data: unknown } | Refusal> =>
      inTurn(async () => {
        const data = await open();
        try {
          return { ok: true, data: await run(data, input, caller) };
        } catch (error) {
          if (error instanceof Refused) return { ok: false, ...error.answer };
          throw error;
        } finally {
          keep(data);
        }
      });
    const act = async (input: unknown, caller: Caller) => {
      const { slow = 350, lost, broken, twice } = (await open()).pretending;
      // It takes as long with a mail to send as without one, or the clock would tell whose address has an account.
      const whole = wait(slow);
      await wait(slow / 2);
      if (fits(broken, name)) throw new Error("The stand-in was told to break off.");
      const answer = await once(input, caller);
      if (fits(twice, name)) await once(input, caller);
      await deliver();
      await whole;
      if (fits(lost, name)) throw new Error("The stand-in was told to lose its answer.");
      return answer;
    };
    return [name, act];
  });
  return Object.fromEntries(acts) as Service<Acts>;
}
