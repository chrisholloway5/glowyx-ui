import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "new-password",
  category: "app-templates",
  family: "recovery",
  title: "New Password",
  description:
    "Sets a new password from the link in the email, and says what happens to other devices.",
  keywords: [
    "reset password",
    "change password",
    "set password",
    "password recovery",
    "sign out other devices",
    "authentication",
  ],
  makeItYours: [
    {
      text: "The section sends nothing by itself. Pass your request as `onSave`, from a file that begins with “use client”, and delete `new-password-sample.ts`. What it throws counts as no answer:",
      code: '<NewPassword\n  onSave={async (values, { signal }) => {\n    const reply = await fetch("/api/new-password", {\n      method: "POST",\n      headers: { "content-type": "application/json" },\n      body: JSON.stringify(values),\n      signal,\n    });\n    if (reply.status === 410) return { ok: false, dead: "expired" };\n    if (reply.status === 422) return { ok: false, errors: await reply.json() };\n    if (!reply.ok) throw new Error("Saving the password failed");\n    return { ok: true };\n  }}\n/>',
    },
    {
      text: "Best is a server that looks at the link before it sends the page: it puts the secret into a cookie that no script can read, leads on to the same page without it, and passes `account` and `devices`, or `dead` with the reason. If the browser has to do it, pass `onCheckLink`. The section takes the secret out of the page's address as soon as it runs and hands it to your functions; until then it can leak, so send the page with `Referrer-Policy: no-referrer` and load no scripts of others.",
      code: '<NewPassword\n  onCheckLink={async (token, { signal }) => {\n    const reply = await fetch("/api/new-password/link", {\n      method: "POST",\n      headers: { "content-type": "application/json" },\n      body: JSON.stringify({ token }),\n      signal,\n    });\n    if (!reply.ok) throw new Error("Looking at the link failed");\n    return reply.json();\n  }}\n/>\n\n// { ok: true, account: "ada@example.com", devices: 2 }\n// { ok: false, dead: "expired" }, or "used", "replaced", "unknown"',
    },
    {
      text: "Looking at a link doesn't use it up; saving does, in the same step as the new password, so that two presses can't both count. Keep only a hash of the secret. Check the password again, against the old one and a list of leaked ones, keep a slow hash of it, end the other sessions if `signOutOthers` is true, and write to the owner that it was changed.",
    },
    {
      text: "A second step isn't skipped by a new password: answer with its address, and people go there. Otherwise they go to the page they wanted, or `home`; `onDone` hands the path to your router.",
      code: 'return { ok: true, data: { href: "/sign-in/code" } };',
    },
    {
      text: "A dead link has one button. It leads to `forgotHref`, or with `onNewLink` has a new one sent to the same inbox without a word about whose that is.",
    },
    {
      text: "For a first password, such as after an invitation, pass another title and no devices. `minLength` is 15; for an account with a second step 8 are enough.",
      code: '<NewPassword title="Choose a password" description={null} devices={0} account="ada@example.com" />',
    },
    {
      text: "Until you pass a function, the section pretends. A password that begins with `same` is the old one, with `wait` it is one try too many, with `late` the link has run out meanwhile, and `offline` gets no answer.",
    },
  ],
  accessibility:
    "A region named by its title. Once the link was looked at, the title of what follows gets the focus, so that it is read. Password managers find whose password it is and change the right entry. How many devices are signed in belongs to the description of the tick. What is wrong with the password stands under it, and the focus goes there.",
  motion: "The bars under the password fill up, and a busy button and the wheel turn.",
} as const satisfies Item;
