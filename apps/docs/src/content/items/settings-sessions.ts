import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "settings-sessions",
  category: "app-templates",
  family: "settings-security",
  title: "Devices and Sessions",
  description: "Every device and program that is signed in, and one press to end any of it.",
  keywords: [
    "active sessions",
    "signed in devices",
    "sign out everywhere",
    "log out other devices",
    "session management",
    "security settings",
  ],
  makeItYours: [
    {
      text: "Pass `sessions` as your server knows them, and `onSignOut` and `onSignOutOthers`. A row goes only once your server has signed it out; otherwise it stays and says why. Without them the section says that it is a sample.",
      code: '"use client";\n\n<SettingsSessions\n  sessions={sessions}\n  onSignOut={(id) => signOut(id)}\n  onSignOutOthers={() => signOutOthers()}\n/>',
    },
    {
      text: "Name a device as people do: “Laptop, Firefox”. Where your server can't tell, write “Unknown device” and take the kind `unknown`. Nobody knows their phone by the long text that a browser sends.",
      code: '{ id: "9f2c", device: "Phone", app: "Tolmere app", kind: "phone", place: "Leeds, United Kingdom",\n  address: "192.0.2.24", lastActiveAt: "2026-06-18T07:41:00Z" }',
    },
    {
      text: "This device stands first and has no button, so that nobody signs themselves out by a slip. Put “Sign out” into the menu of the app.",
    },
    {
      text: "Signing out one asks nothing, since one can sign in again. Signing out all asks once, with the number, as phones and programs stop too.",
    },
    {
      text: "More than nine rows fold to eight and a button for the rest: `shown` sets that. `unusedAfter` is the number of days from which on a row says that nobody uses it.",
    },
    {
      text: "Give back how many were signed out, and the line says the number of your server; without it, it says none. One that is used after it was signed out comes back into the list with the next `sessions`.",
      code: "return { ok: true, data: { signedOut: 4 } };",
    },
    {
      text: "Settings Shell looks for the id `devices`, which this panel has unless you give another.",
    },
  ],
  accessibility:
    "A region named by its title, with a list in it. Each button names its device: “Sign out Phone, Tolmere app”. After one has gone, the focus is on the button of the next, or on the title after the last, and it is said that it is signed out. A failure stands in its row and is said at once.",
  motion: "Nothing moves by itself.",
} as const satisfies Item;
