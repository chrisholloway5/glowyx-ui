import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "two-step-setup",
  category: "app-templates",
  family: "settings-security",
  title: "Two-step Setup",
  description:
    "Switches on the second step: an app, a passkey or messages, one try, and codes to save.",
  keywords: [
    "two-factor",
    "2fa",
    "mfa",
    "authenticator",
    "totp",
    "qr code",
    "recovery codes",
    "backup codes",
  ],
  makeItYours: [
    {
      text: "The section switches nothing on by itself. Pass `onStart` and `onConfirm`, from a file that begins with “use client”, and delete `two-step-setup-sample.ts`. `{ ok: false }` alone is a wrong code; what they throw counts as no answer:",
      code: 'function refusal(reply: Response) {\n  if (reply.status !== 429) throw new Error("The second step can’t be set up");\n  // Without a number the page waits for a minute.\n  return { ok: false as const, retryAfter: Number(reply.headers.get("retry-after")) };\n}\n\n<TwoStepSetup\n  account={account}\n  onStart={async ({ kind, phone }, { signal }) => {\n    const reply = await post("/api/two-step/start", { kind, phone }, signal);\n    if (!reply.ok) return refusal(reply);\n    // For an app: { uri: "otpauth://totp/Tolmere:ada%40example.com?secret=…&issuer=Tolmere" }\n    return { ok: true, data: await reply.json() };\n  }}\n  onConfirm={async ({ kind, code }, { signal }) => {\n    const reply = await post("/api/two-step/confirm", { kind, code }, signal);\n    if (reply.status === 422) return { ok: false };\n    if (!reply.ok) return refusal(reply);\n    return { ok: true, data: { codes: (await reply.json()).codes } };\n  }}\n/>',
    },
    {
      text: "Keep a new key aside until its first code was right, and only then let the account ask for it: whoever closes the page in between must find the account as it was. Ask for the password anew before this page, count the tries, and write to the owner once it is on.",
    },
    {
      text: "The key is in the address that `onStart` answers with. The picture is drawn in the page, so the key goes to no other service; keep it out of your logs too. On a small screen the way into an app on the same device stands first, and the picture is one press away.",
    },
    {
      text: "Make some ten recovery codes from random bytes, keep only their hashes, and send them once. They leave the page as soon as somebody has said that they are saved, and are gone too for whoever left without them and comes back with the back button. Without `codes` in the answer, as for an account that has some, that step is left out.",
    },
    {
      text: "While your server looks at the code or the passkey there is no way back, and a link that is pressed waits: the answer is the only one that has the codes. An answer can still get lost on its way. So if the same account confirms again before it has used a code, answer with new codes, and not that it is on already.",
    },
    {
      text: "A passkey needs what `usePasskey` needs; your server's answer to `onCredential` carries the codes. `kinds` are those that your server can do, the one that you advise first:",
      code: '<TwoStepSetup kinds={["passkey", "app"]} passkey={{ getCreateOptions, onCredential }} />',
    },
    {
      text: '`only="codes"` is the page for new recovery codes: it says that the old ones stop working, and makes new ones at a press. For the list alone, in a page of your own, take `RecoveryCodes` from `two-step-setup-codes.tsx`.',
      code: '<TwoStepSetup only="codes" onMakeCodes={({ signal }) => makeCodes(signal)} />',
    },
    {
      text: "`daysLeft` is for an account that has to have a second step: it says how long it can wait, and at `0` there is no “Not now”. Until you pass functions, the section pretends: `111111` is wrong, `333333` has run out for a text message, `444444` gets no answer and `555555` is one try too many.",
    },
  ],
  accessibility:
    "A region named by its title, which gets the focus with each step. The steps are a list that says how far it is. The picture has a text, and the key beside it is a field to copy or to read in groups of four. The recovery codes are a numbered list in letters where 0 and O differ. “Finish” is never dead: without the tick it says what is missing.",
  motion: "Only a busy button moves.",
} as const satisfies Item;
