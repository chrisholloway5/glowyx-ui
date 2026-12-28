import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "forgot-password",
  category: "app-templates",
  family: "recovery",
  title: "Forgot Password",
  description: "Asks for the address and sends a link, without telling who has an account.",
  keywords: [
    "reset password",
    "lost password",
    "password recovery",
    "magic link",
    "account recovery",
    "authentication",
  ],
  makeItYours: [
    {
      text: "The section sends nothing by itself. Pass your request as `onRequest`, from a file that begins with “use client”, and delete `forgot-password-sample.ts`. What it throws counts as no answer:",
      code: '<ForgotPassword\n  onRequest={async ({ email }, { signal }) => {\n    const reply = await fetch("/api/forgot-password", {\n      method: "POST",\n      headers: { "content-type": "application/json" },\n      body: JSON.stringify({ email }),\n      signal,\n    });\n    if (reply.status === 429) {\n      return { ok: false, retryAfter: Number(reply.headers.get("retry-after")) };\n    }\n    if (!reply.ok) throw new Error("Asking for a link failed");\n    return { ok: true };\n  }}\n/>',
    },
    {
      text: "Your server answers the same for every address, and after the same time: put the email into a queue instead of waiting for it. A bare `{ ok: false }` is shown as sent. Count the tries for each address and each network. The link holds a long random token, of which you keep only a hash; it works once and for a short time, and a newer one ends it. The old password works until a new one is saved, so that nobody can lock somebody else out.",
    },
    {
      text: "Accounts that sign in through a provider or an organisation have no password. Say so in the email, not here.",
    },
    {
      text: "Until you pass a function, the section pretends. Before the @ of the address, `wait` is one try too many and `offline` gets no answer.",
    },
    {
      text: "`defaultEmail` fills in the address from the page for signing in, whose card hands it to `onForgot`. Keep it in the tab, not in the link: addresses of pages end up in logs.",
      code: '<SignInCard onForgot={(email) => sessionStorage.setItem("email", email)} />\n\n// On the next page, in an effect:\nsetEmail(sessionStorage.getItem("email") ?? "");\n\n<ForgotPassword key={email} defaultEmail={email} />',
    },
    {
      text: "`linkMinutes` says how long your link works, `waits` how long people wait before each further email, and `notice` why somebody is here again. `otherWays` in the data file is a promise: name only what your team can do.",
      code: '<ForgotPassword notice="That link has run out. Ask for a new one." linkMinutes={20} waits={[60, 300]} />',
    },
    {
      text: "With `action` the form works without a script too: it posts `email` there. Answer with the same page, `defaultSent`, and the address as `defaultEmail`, so that people see a slip in it.",
    },
  ],
  accessibility:
    "A region named by its title. Once the link is on its way, the answer takes the place of the form and its title gets the focus, so it is read once; the way back leads into the field, where the address still stands. The button that sends again keeps its name while it is too early, and its description says how long it takes. The other ways open from a button with its state.",
  motion: "The other ways unfold, and the busy button moves.",
} as const satisfies Item;
