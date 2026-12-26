import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "two-step-challenge",
  category: "app-templates",
  family: "verify",
  title: "Two-step Challenge",
  description:
    "Asks for the second step after a password, with every other way when that one is lost.",
  keywords: [
    "two-factor",
    "2fa",
    "mfa",
    "authenticator",
    "security key",
    "recovery code",
    "push approval",
  ],
  makeItYours: [
    {
      text: "The section sends nothing by itself. Pass the functions for the ways that you offer, from a file that begins with “use client”, and delete `two-step-challenge-sample.ts`. `{ ok: false }` alone is a wrong code; what they throw counts as no answer:",
      code: '<TwoStepChallenge\n  account={account}\n  ways={ways}\n  onCheck={async ({ way, code, remember }, { signal }) => {\n    const reply = await fetch("/api/two-step", {\n      method: "POST",\n      headers: { "content-type": "application/json" },\n      body: JSON.stringify({ way, code, remember }),\n      signal,\n    });\n    if (reply.status === 429) {\n      return { ok: false, retryAfter: Number(reply.headers.get("retry-after")) };\n    }\n    if (reply.status === 422) return { ok: false, ...(await reply.json()) };\n    if (!reply.ok) throw new Error("Checking the code failed");\n    return { ok: true, data: await reply.json() };\n  }}\n/>',
    },
    {
      text: "`ways` are those of the account, the one that worked last time first: your server knows them after a right password, and nobody may see them before. `to` is what people know a way by, such as the last two digits of a number and never the whole:",
      code: 'const ways = [\n  { id: "app", kind: "app" },\n  { id: "phone-2", kind: "text", to: "12" },\n  { id: "codes", kind: "recovery", left: 7, of: 10 },\n];',
    },
    {
      text: "Nobody is signed in before your server has seen the second step. Until then keep only that the password was right, for a few minutes. Count wrong codes for the account and over all of its ways, take each code once, and keep recovery codes as hashes. They reach you in capitals, without dashes and spaces.",
    },
    {
      text: "`onTap` asks another device. Call `show` with a number that only this page has, and offer it there among others: whoever gets a question that they didn't cause can't say yes by accident. After a no, ask that device nothing more for this sign-in, or somebody with the password goes on until a tired owner says yes. Answer once something was pressed there, and take the question back when `signal` is aborted:",
      code: 'onTap={async ({ way, remember }, { signal, show }) => {\n  const { id, number } = await askDevice(way, { signal });\n  show(number);\n  signal.addEventListener("abort", () => takeBack(id));\n  const said = await waitForAnswer(id, { signal });\n  if (said === "yes") return { ok: true };\n  return said === "no" ? { ok: false, denied: true } : { ok: false, expired: true };\n}}',
    },
    {
      text: "`remember` is off at first. If somebody ticks it, give this browser a secret of its own that you can take back, and end it with a new password. For a passkey it is the third thing that `onCredential` gets: `(credential, action, { way, remember })`. `rememberDays={0}` takes the tick away, and the last digit then sends the code. A recovery code never comes with it.",
    },
    {
      text: "After a recovery code answer with how many are `left`, and people are told before they go on. `support` is what they need when no way is left, and `supportHref` where they write. That way is the one that thieves take: ask for nothing that stands on a bill or a card, write to the account's own mailbox, and wait a day for a no.",
      code: "return { ok: true, data: { left: 6 } };",
    },
    {
      text: "Until you pass functions, the section pretends: `111111` is wrong, `222222` is wrong for the last time, `333333` has run out, `444444` gets no answer and `555555` is one try too many. `LAST-ONE` is the last recovery code, and every second tap is a no.",
    },
  ],
  accessibility:
    "A region named by its title. The other ways are a list of buttons; once one is chosen, or left, the focus goes to the title, which says what to do there. The number for another device is read once with what it is for, and a no is read at once. Codes can be pasted and filled in by a phone or a password manager, so nobody has to remember or copy one. Wrong codes stay readable, and what is wrong stands between the field and the button.",
  motion: "Only a busy button moves.",
} as const satisfies Item;
