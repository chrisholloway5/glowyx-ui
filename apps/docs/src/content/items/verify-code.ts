import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "verify-code",
  category: "app-templates",
  family: "verify",
  title: "Verify Code",
  description:
    "Six digits from an email or a text message, filled in by the phone, a paste or by hand.",
  keywords: [
    "one-time code",
    "otp",
    "sms code",
    "verification",
    "passwordless",
    "confirm phone",
    "authentication",
  ],
  makeItYours: [
    {
      text: "The section sends nothing by itself. Pass `onVerify` and `onResend`, from a file that begins with “use client”, and delete `verify-code-sample.ts`. `{ ok: false }` alone is a wrong code; what they throw counts as no answer:",
      code: '<VerifyCode\n  to={to}\n  expiresIn={600}\n  onVerify={async (code, { signal }) => {\n    const reply = await fetch("/api/code", {\n      method: "POST",\n      headers: { "content-type": "application/json" },\n      body: JSON.stringify({ code }),\n      signal,\n    });\n    if (reply.status === 422) {\n      const { triesLeft, expired } = await reply.json();\n      return { ok: false, triesLeft, expired };\n    }\n    if (reply.status === 429) {\n      return { ok: false, retryAfter: Number(reply.headers.get("retry-after")) };\n    }\n    if (!reply.ok) throw new Error("Checking the code failed");\n    return { ok: true };\n  }}\n  onResend={async ({ signal }) => {\n    const reply = await fetch("/api/code/new", { method: "POST", signal });\n    if (reply.status === 429) {\n      return { ok: false, retryAfter: Number(reply.headers.get("retry-after")) };\n    }\n    if (!reply.ok) throw new Error("Sending the code failed");\n    return { ok: true, expiresIn: 600 };\n  }}\n/>',
    },
    {
      text: "Six digits are few, so all the safety is on your server. Tie the code to the session that asked for it, take it once and for about ten minutes, end it after some five wrong tries, and count the new codes too, or somebody gets five tries with each. Keep a hash of it, and compare in constant time.",
    },
    {
      text: "Until you pass functions, the section pretends: `111111` is wrong, `222222` is wrong for the last time, `333333` has run out, and `444444` gets no answer.",
    },
    {
      text: "`expiresIn` is how many seconds the code still works as the page loads; the time of day is made from it, so it doesn't matter whether two clocks agree. Without it stands what `lasts` says. `resendId` names what was sent, so that the wait goes on after a reload.",
    },
    {
      text: "A phone offers the code from a text message whose last line names your site and the code. An email or a message can also be pasted as a whole. `focusOnLoad` opens the keyboard at once, for a page that people come to by a button.",
      code: "482913 is your code for Tolmere. We never ask you for it.\n\n@tolmere.example #482913",
    },
    {
      text: "Afterwards people go to the page they wanted, or `home`, or where your server says; `onDone` hands the path to your router. `onCall` adds a button that has the code said by a call. For a code of another length pass `length`. A second step after the password, with a choice of ways, is Two-step Challenge.",
      code: 'return { ok: true, data: { href: "/welcome" } };\n\n<VerifyCode to="+44 7700 900 1··" onCall={callMe} changeHref={null} />',
    },
  ],
  accessibility:
    "A region named by its title. The boxes are one group with the name “Code”, and its description says that the last digit sends it. A wrong code stays readable, the words about it stand between the boxes and the button, and the focus goes to the first box, where the next key begins another. While a code is checked the boxes are read-only and keep the focus, so that a phone's keyboard stays open. Until when it works is written down and never counted down aloud.",
  motion: "Only a busy button moves.",
} as const satisfies Item;
