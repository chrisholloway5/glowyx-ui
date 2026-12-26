import type { AccountService, Acts, SignInService, TeamService } from "@/lib/acts";
import { accountService, signInService, teamService } from "@/stand-in";
import type { Service } from "./caller";

/*
 * THE ONE PLACE where your services are connected. All of it runs on your server alone, so a key that you read from
 * `process.env` here never reaches a browser. Never begin its name with NEXT_PUBLIC_.
 *
 * Each service is a set of functions, which lib/acts.ts describes. Put your own in place of one after the other: the
 * pages don't change. A function gets what the page has sent, which anybody can have made up, and the caller with the
 * cookies. It gives `{ ok: true, data }`, or `{ ok: false }` with what went wrong:
 *
 *   signIn: async ({ username, password, remember, next }, caller) => {
 *     const answer = await provider.signIn(username, password, { address: caller.address });
 *     if (answer.waits) return { ok: false, retryAfter: answer.seconds };
 *     if (!answer.session) return { ok: false };
 *     caller.setCookie("session", answer.session, remember ? 30 : undefined);
 *     return { ok: true, data: { href: goOnTo(next) } };
 *   },
 */

/** Who somebody is, and that it is them. */
const signIn: Service<SignInService> = signInService;

/** What belongs to one person: mostly the same provider. */
const account: Service<AccountService> = accountService;

/** Who belongs to a place, and with which role: your own database. */
const team: Service<TeamService> = teamService;

export const connected: Service<Acts> = { ...signIn, ...account, ...team };
