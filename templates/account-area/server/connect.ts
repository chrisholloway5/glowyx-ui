import type {
  AccountService,
  Acts,
  BillingService,
  ChoiceService,
  SignInService,
  TeamService,
} from "@/lib/acts";
import {
  accountService,
  billingService,
  choiceService,
  signInService,
  teamService,
} from "@/stand-in";
import type { Service } from "./caller";
import type { MailService } from "./mail";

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

/** What they have chosen for themselves: your own database, too. */
const choices: Service<ChoiceService> = choiceService;

/**
 * What is paid: your payment service. Five things to get right:
 * - The sum. Work it out here from your own prices, or have it worked out there, and never take one from the page.
 *   `changePlan` gets the sum that was shown only to refuse when it isn't right any more.
 * - The key. Hand it on as the "idempotency key" of the payment. Then a second try after silence pays nothing twice.
 * - The late answer. Banks ask people for a confirmation, and that takes minutes. Answer `underWay` until your
 *   payment service has called you (a "webhook"), and change the plan there and not in `changePlan`. It
 *   can be a no as well: then leave the plan as it is, and say `wasRefused`. Check the signature of each call, and
 *   expect it more than once.
 * - The bill that wasn't paid. `payBill` lets one payment at a time begin for it. Mark it as under way in the same
 *   step in which you look whether it is still to be paid, or two windows pay it twice.
 * - The card. `startCard` leads to a page of the payment service, so that no number of a card comes through here.
 */
const billing: Service<BillingService> = billingService;

export const connected: Service<Acts> = {
  ...signIn,
  ...account,
  ...team,
  ...choices,
  ...billing,
};

/**
 * Sends a mail. mails/letters.ts has the words of each, and mails/render.tsx makes HTML and text of it. The sample
 * does nothing here: it shows its mails at the top of each page. As soon as this sends them, they really arrive, so
 * sign up with an address of your own to see it:
 *
 *   send: async (mail) => {
 *     const { subject, html, text } = await renderMail(mail);
 *     await provider.send({ from: site.email, to: mail.to, subject, html, text });
 *   },
 */
export const mail: MailService = {
  send: async () => {},
};
