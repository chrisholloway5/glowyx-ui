import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "settings-password",
  category: "app-templates",
  family: "settings-security",
  title: "Password Settings",
  description:
    "Changes the password, or adds a first one for people who came in through a provider.",
  keywords: [
    "change password",
    "new password",
    "current password",
    "password form",
    "security settings",
    "password strength",
  ],
  makeItYours: [
    {
      text: 'Pass `onSave`. It gets the present password, the new one as it was typed, and whether to sign out everywhere else. Return `{ ok: false, errors: { current: "…" } }` for a wrong one: that field alone is marked, and the new one stays. Without `onSave` the section says that it is a sample.',
      code: '"use client";\n\n<SettingsPassword\n  account="ada@example.com"\n  changedAt={account.passwordChangedAt}\n  devices={sessions.length - 1}\n  onSave={(change) => changePassword(change)}\n  onForgot={() => sendResetLink()}\n/>',
    },
    {
      text: "After it has worked the form goes, and one line says so. A form that stays filled looks as if nothing had happened, and password managers miss the change.",
    },
    {
      text: "Give back how many devices were signed out, and the line says the number.",
      code: "return { ok: true, data: { signedOut: 3 } };",
    },
    {
      text: "`hasPassword={false}` is for people who came in through a provider: nothing asks for a present password then. Name the provider, and the first line says what it is for.",
      code: '<SettingsPassword hasPassword={false} provider="Northpass" />',
    },
    {
      text: "Ask who is there before you save a first password. Nothing on the page asks for it, and whoever sits at an unlocked computer would have a way in of their own. Let `onSave` answer `{ ok: false, stepUp: true }` and wrap it with `useStepUp`: the question comes up, and the password is saved after it.",
      code: 'const protect = useStepUp();\n\n<SettingsPassword\n  hasPassword={false}\n  onSave={(change) => protect(() => addPassword(change), { action: "add a password" })}\n/>',
    },
    {
      text: "`onForgot` sends the link of your Forgot Password page to the address that is known. It signs nobody out.",
    },
    {
      text: "`minLength` is 15, which is right for an account without a second step; 8 is enough with one. Ask for the same on your server, and look the new password up in a list of leaked ones there. Don't ask people to change it every few months.",
    },
    {
      text: "`locked` is for a company that signs its people in by itself: the reason stands in place of the fields.",
      code: '<SettingsPassword locked={{ reason: "You sign in through Harbour Studio, without a password of your own here." }} />',
    },
  ],
  keyboard: [{ keys: "Enter", action: "In a field, sends the form." }],
  accessibility:
    "A region named by its title. The two fields tell password managers apart which password is the present one and which is new. A wrong one is an error of its field and takes the focus. After a change the focus goes to the line that says so, since the form it was in is gone.",
  motion: "Nothing moves by itself. The strength grows as somebody types.",
} as const satisfies Item;
