import type { Act, DataOf, InputOf, Refusal } from "@/lib/acts";
import type { Caller, CookieName } from "@/server/caller";
import { accountService, billingService, choiceService, signInService, teamService } from ".";

/*
 * Answers in the page itself, for a demo that is made of plain files and has no server. Never use it for true
 * accounts: whatever is decided in a browser, the person in front of it decides.
 */

const JAR = "sample-browser";

/** What would be cookies. They only name what lies in the sample, and nothing is a secret. */
function jar(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(JAR) ?? "null") ?? { session: "s1" };
  } catch {
    return { session: "s1" };
  }
}

export const callerInPage = (as: string | null): Caller => ({
  cookie: (name) => jar()[name],
  setCookie: (name: CookieName, value) => {
    const next = jar();
    if (value === null) delete next[name];
    else next[name] = value;
    localStorage.setItem(JAR, JSON.stringify(next));
  },
  browser: navigator.userAgent,
  address: "192.0.2.14",
  as,
});

const acts = {
  ...signInService,
  ...accountService,
  ...teamService,
  ...choiceService,
  ...billingService,
};

export function answerInPage<Name extends Act>(
  act: Name,
  input: InputOf<Name>,
  as: string | null,
): Promise<{ ok: true; data: DataOf<Name> } | Refusal> {
  // What goes over a line comes back as another object, and never with a function in it.
  const run = acts[act] as (input: unknown, caller: Caller) => Promise<unknown>;
  return run(structuredClone(input), callerInPage(as)).then((answer) =>
    structuredClone(answer),
  ) as Promise<{ ok: true; data: DataOf<Name> } | Refusal>;
}
