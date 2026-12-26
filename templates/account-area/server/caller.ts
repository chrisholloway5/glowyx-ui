import type { Act, DataOf, InputOf, Refusal } from "@/lib/acts";

/**
 * What a browser brings along by itself. `session` says who is signed in. The others each name one errand that is
 * under way, so that no address has to: a sign-in that lacks its second step, a new account, and what a link out of
 * a mail has opened. `known` remembers who has shown their second step here.
 */
export type CookieName =
  "session" | "known" | "sign-in" | "sign-up" | "link-password" | "link-confirm" | "link-invite";

/** Who asks, as far as the request itself tells. */
export interface Caller {
  cookie: (name: CookieName) => string | undefined;
  /** `null` takes it away. Without `days` it goes when the browser is closed. */
  setCookie: (name: CookieName, value: string | null, days?: number) => void;
  /** What the browser says that it is. Anybody can write anything there. */
  browser: string;
  /** Where the request comes from, to count tries by. */
  address: string;
  /** Whom the page was opened for: its words mustn't be saved for somebody who has signed in since. */
  as: string | null;
}

/** An answer to one of the acts in lib/acts.ts, on the server's side. */
export type Served<Name extends Act> = (
  input: InputOf<Name>,
  caller: Caller,
) => Promise<{ ok: true; data: DataOf<Name> } | Refusal>;

export type Service<Acts> = { [Name in keyof Acts & Act]: Served<Name> };
