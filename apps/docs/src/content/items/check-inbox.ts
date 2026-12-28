import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "check-inbox",
  category: "app-templates",
  family: "verify",
  title: "Check Your Inbox",
  description: "Says which email to look for, sends it again and lets people mend a wrong address.",
  keywords: [
    "verify email",
    "confirm email",
    "email sent",
    "resend",
    "magic link",
    "confirmation",
    "authentication",
  ],
  makeItYours: [
    {
      text: "The section sends nothing by itself. Pass `onResend` and `onChangeAddress`, from a file that begins with “use client”, and delete `check-inbox-sample.ts`. What they throw counts as no answer:",
      code: '<CheckInbox\n  email={email}\n  resendId={mail.id}\n  onResend={(email, { signal }) => send("/api/confirm/again", { email }, signal)}\n  onChangeAddress={(email, { signal }) => send("/api/confirm/address", { email }, signal)}\n/>\n\nasync function send(path: string, body: object, signal: AbortSignal) {\n  const reply = await fetch(path, {\n    method: "POST",\n    headers: { "content-type": "application/json" },\n    body: JSON.stringify(body),\n    signal,\n  });\n  if (reply.status === 429) {\n    return { ok: false as const, retryAfter: Number(reply.headers.get("retry-after")) };\n  }\n  if (!reply.ok) throw new Error("Sending the email failed");\n  return { ok: true as const, resendId: (await reply.json()).id };\n}',
    },
    {
      text: "Your server knows from the session who is asking, and takes no address of somebody else's account. It counts the emails for each address and each network, ends the older links with each new one, and answers the same for an address that has an account: the email tells its owner. A link that only confirms an address shows a button first, because some mail programs open every link by themselves.",
    },
    {
      text: "With `onCheck` the page goes on by itself. It is asked every five seconds while the page can be seen (`checkEvery`), and at once when somebody comes back. Answer with what became of the mail. Then people go to the page they wanted, or `home`; `onDone` hands the path to your router:",
      code: '<CheckInbox\n  onCheck={async ({ signal }) => (await fetch("/api/confirm/status", { signal })).json()}\n  onDone={(path) => router.push(path)}\n/>\n\n// "sent", "confirmed", "expired", or "bounced" for an email that came back',
    },
    {
      text: "Until you pass functions, the section pretends. Before the @ of a new address, `wait` is one try too many and `offline` gets no answer.",
    },
    {
      text: "`resendId` names the email, so that the wait goes on after a reload; only the moment when it ends is kept, in the tab. Take an id of your server's and never the address. `waits` are the seconds before each further mail.",
    },
    {
      text: "Say in `mail` who the email is from and what its subject says, in the very same words. If it holds a code too, `codeHref` leads to the page for it. For another picture pass `picture`, or null for none; for an address that nobody may change, `onChangeAddress={null}`.",
    },
  ],
  accessibility:
    "A region named by its title. The address stands whole on a line of its own and wraps after the @. The button that sends again keeps its name and the focus while it is too early, and its description says how long it takes. The field for another address gets the focus when it opens and gives it back when it closes. What became of the email is read once, when it changes. The picture is decoration.",
  motion: "Only a busy button moves.",
} as const satisfies Item;
