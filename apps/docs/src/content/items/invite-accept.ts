import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "invite-accept",
  category: "app-templates",
  family: "invites",
  title: "Accept an Invitation",
  description: "Says who invites whom into what, with a way for the wrong account and a dead link.",
  keywords: ["invite", "join workspace", "team invitation", "onboarding", "member", "invite link"],
  makeItYours: [
    {
      text: "Your server reads the link and says who stands before the page. Opening it changes nothing, since the scanner of a mailbox opens every link: somebody joins only by a press, which your server gets by POST.",
      code: '<InviteAccept\n  state={state}\n  signedInAs={account?.email}\n  invite={{\n    inviter: { name: inviter.name, picture, confirmed: inviter.emailVerified },\n    workspace: { name: workspace.name, picture: logo },\n    email: invitation.email,\n    people: 9,\n    lastDay: "2026-06-23",\n  }}\n/>',
    },
    {
      text: "The `state` is `ready` for the invited address, `other` for another account, `known` and `new` for somebody who is signed out, and `member`, `expired`, `withdrawn`, `full` or `company`. Say `known` only if the link came from the invited mailbox, and `member` only to somebody who is signed in: both tell that the address has an account. `new` offers both ways and tells nothing.",
    },
    {
      text: "Whoever holds the link reads this page, and links are passed on. So hand over the `faces` only for `ready`, and for `other` an `email` that is cut short, such as `a…@example.com`. A link that somebody could copy proves no mailbox: then `onSignUp` makes no account yet. It answers the same whether the address has one or not, and an email to that address does the rest:",
      code: 'return { ok: true, data: { href: "/check-inbox" } };',
    },
    {
      text: "Pass `onJoin`, `onSignUp` and `onAsk` from a file that begins with “use client”, and delete `invite-accept-sample.ts`. An answer with a `state` shows what has become of the invitation meanwhile; what they throw counts as no answer:",
      code: 'onJoin={async ({ as }, { signal }) => {\n  const reply = await fetch("/api/invitation/join", {\n    method: "POST",\n    headers: { "content-type": "application/json" },\n    body: JSON.stringify({ as }),\n    signal,\n  });\n  if (reply.status === 410) return { ok: false, state: "expired" };\n  if (reply.status === 429) {\n    return { ok: false, retryAfter: Number(reply.headers.get("retry-after")) };\n  }\n  if (!reply.ok) throw new Error("Joining failed");\n  return { ok: true, data: { href: "/harbour" } };\n}}',
    },
    {
      text: "Your server decides about the address, and never the page: take the one from the invitation when an account is made, never give an account that is there a new password or a new name, and refuse `current` unless the workspace allows it. Make the link's secret long and random, keep its hash, and end it with the first use. A new one that somebody asks for goes to the invited mailbox and not to whoever asks.",
    },
    {
      text: "Invitations are used to send strangers a text. The name of whoever invites is shown as words and never as a link; keep it short on your server, and pass `confirmed: false` for an address that was never confirmed, which warns the reader.",
    },
    {
      text: "Whoever signs in or changes the account comes back here, as this page is the `next` of those links. After joining they go to `next`, to `home`, or to where your server says. On the pages in between, the invitation stays in sight as their `errand`:",
      code: '<SignInCard errand="Ines asks you into Harbour Studio" />',
    },
    {
      text: 'Until you pass functions, the section pretends. With `state="new"` a password that begins with `gone` finds the invitation run out, and one that begins with `offline` gets no answer.',
    },
  ],
  accessibility:
    "A region named by its title, which is the whole sentence: who invites you, and to what. The pictures are decoration, and how many people are there is written beside the faces. If the invitation dies while the page is open, the title changes and gets the focus. Both addresses of a wrong account are words in one sentence. On a phone the button stays at the bottom of a long page.",
  motion: "Only a busy button moves.",
} as const satisfies Item;
