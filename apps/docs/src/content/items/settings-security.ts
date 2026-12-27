import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "settings-security",
  category: "app-templates",
  family: "settings-security",
  title: "Security Settings",
  description:
    "What protects the account at a glance, the next thing to do, and what happened lately.",
  keywords: [
    "account security",
    "security overview",
    "two factor",
    "passkeys",
    "recovery codes",
    "login history",
    "suspicious sign-in",
  ],
  makeItYours: [
    {
      text: "Pass what your server knows as `protection` and `events`. Every row leads on by `hrefs`: to a page of its own, or to a panel on the same page.",
      code: '"use client";\n\n<SettingsSecurity\n  protection={{\n    password: { changedAt: "2026-01-14T16:05:00Z" },\n    passkeys: 3, secondStep: "An app on your phone", recoveryCodes: 7,\n    devices: 5, providers: ["Northpass"],\n  }}\n  events={events}\n  hrefs={{ passkeys: "/account/passkeys" }}\n/>',
    },
    {
      text: "On top stands one thing to do, or that nothing is left. `settings-security-advice.ts` decides which: a second step first, then recovery codes that run out. There is no score out of 100, which scares people and explains nothing, and the age of a password is no fault.",
    },
    {
      text: "Password Settings and Devices and Sessions fit below it on the same page: the rows lead to their ids, `password` and `devices`.",
      code: "<SettingsSecurity />\n<SettingsPassword />\n<SettingsSessions />",
    },
    {
      text: "An event with `isOdd` is asked about on top: “Was this you?”. “No” leads through three steps, and the first signs out everybody else. Pass `onSignOutOthers` and `onThatWasMe`; without them the section says that it is a sample.",
      code: '<SettingsSecurity\n  events={[{ id: "7c1", text: "Signed in on Unknown device", place: "Lisbon, Portugal", at: "2026-06-18T03:12:00Z", isOdd: true }]}\n  onSignOutOthers={({ oddEvent }) => signOutOthers(oddEvent)}\n  onThatWasMe={(id) => remember(id)}\n/>',
    },
    {
      text: "`oddEvent` is what wasn't theirs. Hand it in without `isOdd` from then on, or it is asked about at the next visit too. The three steps stay on the page until somebody has done them, whatever `events` says meanwhile.",
    },
    {
      text: "`managed` is for rows that the company looks after. They say so in place of their button. Where your service has no passkeys or no other services at all, pass `passkeys: null` or `providers: null`, and the row isn’t there.",
      code: '<SettingsSecurity managed={{ by: "Harbour Studio", rows: ["password", "secondStep"] }} />',
    },
  ],
  accessibility:
    "Regions named by their titles, and lists in them. Every button names what it is about, such as “Manage passkeys”, so that it makes sense when it is read alone. What is there or missing stands in words. An odd event that comes while the page is open is said at once, and each of the three steps hands the focus to the next.",
  motion: "Nothing moves by itself.",
} as const satisfies Item;
