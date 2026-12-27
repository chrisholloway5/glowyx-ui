# Snecklow, the pages round an account

Getting in, settings, a team, a plan and its bills: a Next.js app with TypeScript and Tailwind CSS, made of the sections and components of [Glowyx UI](https://glowyx-ui.com).

This template is free for non-commercial use, under the terms in `LICENSE`. Commercial use needs a paid licence: [licence and prices](https://glowyx-ui.com/docs/pricing/).

```bash
npm install
npm run dev
```

Open http://localhost:3000. It runs without a key and without any service: a stand-in answers, and the dark strip on top of each page says so. **Post** in that strip has the mails that would have been sent. **See every state** leads to a page with a link into each state of each page: a card that the bank refuses, a link that has run out, a server that doesn't answer. Everybody's password in the sample stands there too.

Snecklow is an invented product that knows who has which key. `/keys` is its only page, and your own product begins there.

## Connect your services in one file

`server/connect.ts`. It names five services and the one that sends mails:

| Service | What it answers for | Where it mostly comes from |
|---|---|---|
| `signIn` | Signing in and up, second step, links out of mails, sessions | Your sign-in service |
| `account` | Name, addresses, password, devices, closing the account | The same |
| `team` | Members, roles, invitations | Your own database |
| `choices` | Appearance and notifications | Your own database |
| `billing` | Plan, card, bills | Your payment service |
| `mail` | Sending a mail | Your mail service |

`lib/acts.ts` describes every function: what it gets, what it gives back, and what a refusal can say. The pages know nothing else, so none of them changes when you put your own in place of the stand-in, one service after the other. A function that you have not written yet can go on being answered by the stand-in while you build, but never for true accounts.

The seventeen mails are in `mails/letters.ts`. `renderMail` in `mails/render.tsx` makes HTML and plain text of each.

Then take the stand-in out:

1. Delete `stand-in/`, `app/sample/` and `app/api/sample/`.
2. Delete `<SampleStrip />` in `components/front.tsx` and `components/hall.tsx`, and the pages `sample` and `sampleCard` in `content/site.ts`.
3. In `lib/ask.ts` write `return askServer(act, input, options)` in `ask`, and delete the part for `NEXT_PUBLIC_WITHOUT_SERVER`.

TypeScript names whatever is still missing.

## What your server decides, and never the browser

A page can hide a button. Whoever wants to can still send what the button would have sent, so each function in `server/connect.ts` has to look for itself:

- **Who asks, and what they may do.** With each request, from the cookie. `lib/rights.ts` has the rights of each role, for both sides. Leave out of an answer what somebody may not know, such as who has no second step: what a page only hides can be read all the same.
- **The same answer for every address.** `signUp`, `askNewPassword` and `signIn` never say whether an address has an account, and neither may the time they take: send the mail after the answer, or answer after a fixed time.
- **How often somebody may try.** Count wrong passwords for each name, for each network address and over all, and wrong codes for each person. Answer with `retryAfter`, and the page counts the seconds down.
- **How many mails go to one address.** Whoever signs up or invites writes in a stranger's address as easily as their own. Send a few in a row, and then no more for a while.
- **Passwords.** Insist on the length in `content/site.ts`, refuse those that are known from leaks, and keep a slow hash made for passwords, such as Argon2id. The stand-in does the last two only for show.
- **Links and codes.** Make each at random, keep only a hash of it, let it work once and not for long, and make the ones before it worthless. Opening a link may change nothing: programs that look through mails open them too. A code of an app stands there for half a minute and longer, and lets in only once. Recovery codes belong to one second step: once it is off or set up anew, those from before are worth nothing, and every browser is asked for a code again.
- **What a new password ends.** Every link, every sign-in that is halfway through, and the other devices if they were ticked. A link that was sent to an address which has left the account opens nothing any more.
- **Whether it is still them.** Answer `stepUp` before something dangerous if nobody has shown a password or a code lately: another address, the second step, a role, taking somebody out, the plan, the card, closing the account. The page asks, and then does it once more.
- **The last owner.** Look whether one is left in the same transaction that takes one away.
- **Every sum.** From your own prices, never from the page. `changePlan` gets the sum that was shown only to refuse when it isn't right any more.
- **Whether it was paid.** Hand the `key` on to your payment service, and nothing is paid twice. Banks answer late: say `underWay`, and change the plan when your payment service calls you. A late answer can be a no: leave the plan as it is, and say so with `wasRefused`, since whoever pressed the button may have left the page.
- **One change at a time.** While the bank thinks about one change of the plan, refuse the next one, and do the same when somebody wants to end the plan or to keep it.
- **One payment at a time for each bill.** A bill that was refused can be paid on its page, with a new card, with a change of plan, or by a try of your own, and in two windows at once. `payBill` looks whether it is still to be paid and marks it as under way in one step, and only then asks your payment service. The page and the link in the mail open nothing by themselves: whoever comes has to be signed in, and may have to be let in to the bills.
- **What a bill says.** It comes to what was taken, also when some of it was left over from before. Once it is out, nothing in it changes: not the sum, and not the name and the address either, which `billTo` of each bill holds as they were on that day. What was wrong stands right on a second one.
- **What closing an account ends.** The plan at your payment service, or that goes on taking money for a place where nobody is left.

`server/answer.ts` stands in front of all of them. It takes requests from your own pages alone, sets cookies that no script can read, and never writes down what was sent. It reads the network address out of the last part of `x-forwarded-for`, which is only right if your host writes it there. Look that up, since the counting stands on it. `next.config.ts` lets no other site show a page of yours in a frame, where it could catch the clicks.

No password, code or link is kept in the browser. What stands after the `#` in the link of a mail never reaches a server's log. The page takes it out of the address at once, shows it to your server once, and goes on with a cookie.

## Make it yours

1. **Name, address and pages:** `content/site.ts`. Menus, mails, the sitemap and the pictures beside shared links follow it.
2. **Logo:** `components/brand.tsx`, and `app/icon.svg` for the sign in the browser's tab.
3. **Look:** `content/look.ts` and `app/look.css`. The [theme maker](https://glowyx-ui.com/theme/) of Glowyx UI writes new ones for you. Brick, stone, brass and wood are colours in `app/globals.css`, for day and for night. The house stands in `components/house.tsx`, and what hangs beside its doors in `components/things.tsx`. `colour` in `content/site.ts` and `app/icon.svg` are changed by hand.
4. **Roles:** `lib/rights.ts`, and their words in `components/settings-members/settings-members-data.tsx`.
5. **Plans:** `content/plans.ts`. The one that costs nothing is what somebody has once theirs has ended. If you have none, say what comes then in `components/end-plan.tsx` and `components/payment-failed/payment-failed-data.tsx`.
6. **Words of a page:** `components/<section>/<section>-data.tsx`.
7. **What somebody can be told:** `components/settings-notifications/settings-notifications-data.tsx`.

## What it can't do yet

- Passkeys, codes by text message, and signing in with another provider. The sections have places for them: `settings-security`, `two-step-challenge`, `sign-in-card`.
- Telling people what they have ticked. The page for notifications keeps each choice, and only the seventeen mails are ever sent. Before your server sends anything else, it has to look at what `choices` holds.
- Notes in the browser or on a phone. The page for notifications leaves the first out while `hasBrowser` is `false`, and another way is one more line in `ways`, in the same file.
- One person belongs to one place. A list to change between several is yours to add.
- The address that your payment service calls when a bank has answered late. It is a route of its own, such as `app/api/payments/route.ts`: `server/answer.ts` lets in your own pages alone. `server/connect.ts` says what to look at in it.
- Taxes that differ. `tax` in `content/plans.ts` is one sentence for everybody, under every sum and every bill. Rates by country, companies that pay none, and a bill with the rate and the sum of the tax on it are yours to add, or your payment service's. Ask somebody who knows the law where you sell.
- What happens by the clock. The stand-in looks what is due whenever somebody opens a page. Your payment service does that for plans and bills. Deleting what is to be deleted needs a job of your own.

## Before it goes live

- [ ] `server/connect.ts` names your own services, and the stand-in is gone.
- [ ] You have tried each state of the page **All states** with them, above all a payment that is refused, one that answers late, and one that never does.
- [ ] `url`, `email`, `address` and `taxNumber` in `content/site.ts` are yours. The address stands in every mail and on every bill.
- [ ] You keep what the pages promise, or have written something else there: a closed account can be opened again for 30 days, and then name, picture and addresses are deleted (`components/close-account.tsx`), and whoever has lost everything hears from you within two days (`app/help/page.tsx`).
- [ ] The terms and the privacy page are your own. `app/terms/page.tsx` and `app/privacy/page.tsx` are samples and no legal advice.
- [ ] Somebody else has looked for ways round it. A sign-in is worth a second pair of eyes.

`npm run build` writes an app that any host for Next.js can serve. It needs a server. If it stands below a path, such as `/app`, set `NEXT_PUBLIC_BASE_PATH=/app` when you build it.
