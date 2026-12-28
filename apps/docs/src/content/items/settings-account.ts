import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "settings-account",
  category: "app-templates",
  family: "settings-you",
  title: "Account Settings",
  description:
    "The address you sign in with, the ones that get you back in, a phone number, and the end.",
  keywords: [
    "change email",
    "email address",
    "recovery email",
    "phone number",
    "delete account",
    "close account",
    "account settings",
  ],
  makeItYours: [
    {
      text: "Pass what is saved as `account`, and your server as `actions`. Each action returns nothing if it worked, or `{ ok: false, message }`; what is wrong with an address goes by `errors.email`. Without `actions` the section says that it is a sample.",
      code: '"use client";\n\n<SettingsAccount\n  account={account}\n  actions={{ changeEmail, cancelChange, addEmail, removeEmail, makeMain, sendAgain, savePhone }}\n/>',
    },
    {
      text: "A new address counts only once somebody has opened the link that was sent there. Until then the old one goes on working, both stand on the page, and the change can be taken back. Write to the old address too, with a way to stop it: a slip or a stranger would lock people out for good.",
    },
    {
      text: "`isConfirmed: false` in the account says that nobody has opened the link for the main address yet, as after signing up: the page says so, and sends the email again.",
    },
    {
      text: "Ask who is there before an address or the number changes: somebody may sit at a computer that was left open. That goes for `changeEmail`, `addEmail`, `removeEmail`, `makeMain` and `savePhone`. Let your action answer `{ ok: false, stepUp: true }` and wrap it with `useStepUp`: the question comes up, and the change goes on after it.",
      code: 'const protect = useStepUp();\n\nconst changeEmail = (address: string) =>\n  protect(() => sendLink(address), { action: "change your email address" });',
    },
    {
      text: "Where a company sets the address, `locked` closes the first panel with the reason. Whoever signs in still sees which address it is.",
      code: '<SettingsAccount locked={{ reason: "Harbour Studio sets your address. Ada Berg can change it." }} />',
    },
    {
      text: "Leave `phone` out of the account if your app sends no codes there, and the panel is gone. It promises a way back in.",
      code: "<SettingsAccount account={{ email, waiting: null, others: [] }} actions={actions} />",
    },
    {
      text: "`isPhoneNeeded` takes the button away that removes the number, and says why, while the second step sends its codes there.",
    },
    {
      text: "`closeBlocked` says why somebody can't close their account yet, such as the only owner of a workspace, and leads to what has to be done first. With `null` there is a button that leads to `closeHref`; ask once more on that page.",
      code: '<SettingsAccount closeBlocked={null} closeHref="/settings/account/close" />',
    },
    {
      text: "Settings Shell looks for the ids `email`, `phone` and `close`, which stand on these panels: its search leads straight to them.",
    },
  ],
  keyboard: [
    { keys: "Enter", action: "In an open field, sends it." },
    { keys: "Escape", action: "Closes an open field, and goes back to the button that opened it." },
  ],
  accessibility:
    "Four regions, each named by its title. Whether an address is confirmed or waits stands beside it in words. A field that opens takes the focus, and closing it gives the focus back; after a change the focus goes to what has come in its place. Every button names what it is for, and what has worked or failed is said aloud.",
  motion: "Nothing moves by itself. The seconds until an email can be sent again count down.",
} as const satisfies Item;
