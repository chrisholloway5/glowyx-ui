import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "sign-up-card",
  category: "app-templates",
  family: "sign-up",
  title: "Sign-up Card",
  description: "Name, address and one password with honest advice: an account in under a minute.",
  keywords: [
    "register",
    "registration",
    "create account",
    "join",
    "password strength",
    "consent",
    "authentication",
  ],
  makeItYours: [
    {
      text: "The card sends nothing by itself. Pass your request as `onSignUp`, from a file that begins with “use client”, and delete `sign-up-card-sample.ts`. What `onSignUp` throws counts as no answer:",
      code: '<SignUpCard\n  onSignUp={async (values, { signal }) => {\n    const reply = await fetch("/api/sign-up", {\n      method: "POST",\n      headers: { "content-type": "application/json" },\n      body: JSON.stringify(values),\n      signal,\n    });\n    if (reply.status === 429) {\n      return { ok: false, retryAfter: Number(reply.headers.get("retry-after")) };\n    }\n    if (!reply.ok) throw new Error("Signing up failed");\n    return { ok: true };\n  }}\n/>',
    },
    {
      text: "For an address that has an account, let your server answer as for a new one, after the same time, and send its owner an email that says so. The answer can be read by whoever asks, so hiding it in the page protects nobody. Where it is no secret who is with you, answer `{ ok: false, taken: true }`: the card says it at the field, with a way to sign in.",
    },
    {
      text: "Your server checks everything again: the length, a list of leaked passwords, whether the address belongs to whoever typed it. Keep only a slow hash of the password (Argon2id, scrypt or bcrypt), and limit how often a network may ask. What it has against one field goes into `errors`:",
      code: 'return { ok: false, errors: { password: "This password was in a leak. Choose another one." } };',
    },
    {
      text: "Until you pass a function, the card pretends. Before the @ of the address, `leaked` has a password that others know, `wait` is one try too many, `offline` gets no answer, and `taken` has an account.",
    },
    {
      text: "Afterwards people go to `inboxHref`, the page that says where the email went. `onDone` hands the path to your router, and the address, so that the next page can say it; don't put it into the link. If an account is ready at once, `inboxHref={null}` leads to the page somebody wanted, or `home`.",
      code: '<SignUpCard\n  onDone={(path, { email }) => {\n    sessionStorage.setItem("email", email);\n    router.push(path);\n  }}\n/>',
    },
    {
      text: "The terms are a sentence and no tick. Where a law asks for one, pass its words as `consent`: nobody goes on without it. The tick for news is off, as many laws ask, and `news={null}` takes it away. `minLength` is 15; with a second step after each sign-in, 8 are enough.",
    },
    {
      text: "From an invitation pass its address as `invitedEmail` and a line as `errand`. While nobody new can come in, `closed` takes the place of the form:",
      code: '<SignUpCard errand="Ines asks you into Harbour Studio" invitedEmail="ada@example.com" />\n\n<SignUpCard\n  title="Tolmere is full for now"\n  description={null}\n  closed={{ words: "We take nobody new until May.", action: "Ask for a place", href: "/ask" }}\n/>',
    },
  ],
  accessibility:
    "A region named by its title. There is one field for the whole name and one for the password, with a button that shows it, so nobody types it twice. Nothing is called wrong before somebody has left a field, and a field that is passed by empty only after a press on the button. How hard the password is to guess is said after a pause, and not at each key. The focus goes to the first field that needs another look.",
  motion: "The bars under the password fill up, and the busy button moves.",
} as const satisfies Item;
