import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "sign-in-card",
  category: "app-templates",
  family: "sign-in",
  title: "Sign-in Card",
  description:
    "Address, password, passkey and two providers in one quiet card: what most apps need.",
  keywords: [
    "login",
    "log in",
    "sign in",
    "password",
    "passkey",
    "single sign-on",
    "authentication",
  ],
  makeItYours: [
    {
      text: "The card sends nothing by itself. Pass your request as `onSignIn`, from a file that begins with “use client”, and delete `sign-in-card-sample.ts`. `{ ok: false }` alone is a pair that doesn't match, one with `retryAfter` is a try too many, and what `onSignIn` throws counts as no answer:",
      code: '<SignInCard\n  onSignIn={async (values, { signal }) => {\n    const reply = await fetch("/api/sign-in", {\n      method: "POST",\n      headers: { "content-type": "application/json" },\n      body: JSON.stringify(values),\n      signal,\n    });\n    if (reply.status === 401) return { ok: false };\n    if (reply.status === 429) {\n      return { ok: false, retryAfter: Number(reply.headers.get("retry-after")) };\n    }\n    if (!reply.ok) throw new Error("Signing in failed");\n    return { ok: true };\n  }}\n/>',
    },
    {
      text: "Your server has the locks. Compare a slow hash (Argon2id, scrypt or bcrypt), and hash as well when the address is unknown, so that both take the same time. Give the same answer for both. Count the tries for each address and each network, also those for addresses without an account, and answer with the seconds to wait; without a number in `retryAfter` the card waits a minute. The card makes none of this safe by itself.",
    },
    {
      text: "Until you pass a function, the card pretends. As the password, `wrong` is refused, `wait` is one try too many, and `offline` gets no answer.",
    },
    {
      text: "Afterwards people go to the `next` in the page's address, such as `/sign-in?next=/orders`, if it is a page of your own site, and else to `home`. The links to signing up and to a new password take it along. For a second step return its address. `onDone` hands the path to your router:",
      code: 'return { ok: true, data: { href: "/sign-in/code" } };\n\n<SignInCard home="/plans" onDone={(path) => router.push(path)} />',
    },
    {
      text: "`errand` says on the first line what somebody signs in for, and `notice` what has happened. `onForgot` hears the address, so that you can fill it in on the next page. Don't put it into the link: addresses of pages end up in logs.",
      code: '<SignInCard errand="To open Harbour plan" notice="You were signed out after a day without a visit." />',
    },
    {
      text: "Give each provider the `href` where signing in begins on your server, and `lastProvider` the one that was used last on this device. For passkeys pass `passkey` with the two functions that usePasskey asks for; `passkey={null}` takes the button away, `providers={[]}` the accounts from elsewhere, `withPassword={false}` the form.",
    },
    {
      text: 'With `action` the form works without a script too: it posts `username`, `password` and `remember` there. On a page with a header, `className="min-h-0 grow"` lets the card take the room that is left.',
    },
  ],
  accessibility:
    "A region named by its title. Password managers and phones find both fields, nothing hinders pasting, and the link for a lost password comes after the password for whoever goes by the keys. When the pair doesn't match, the words stand under the password, and the focus goes there with the password selected: it can be shown and mended. A message about the whole form is read once, at once. Nothing takes the focus as the page loads.",
  motion: "Only the busy button moves.",
} as const satisfies Item;
