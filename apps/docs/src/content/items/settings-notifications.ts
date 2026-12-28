import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "settings-notifications",
  category: "app-templates",
  family: "settings-you",
  title: "Notification Settings",
  description: "What to be told about and where, with a pause, quiet hours and a daily summary.",
  keywords: [
    "notification preferences",
    "email preferences",
    "push notifications",
    "do not disturb",
    "quiet hours",
    "daily digest",
    "snooze",
  ],
  makeItYours: [
    {
      text: "Pass `notifications` as they are saved, and `actions`. A tick is saved at once. When your server refuses one, only that one goes back, and its row says why. What another tab has changed shows as soon as you pass it, tick by tick. Without `actions` the section says that it is a sample.",
      code: '"use client";\n\n<SettingsNotifications\n  notifications={saved}\n  actions={{ saveTicks, pause, goOn, saveTimes }}\n  address={account.email}\n/>',
    },
    {
      text: "`saveTicks` gets a list, since the tick over a way changes several at once. Save all of them or none.",
      code: 'async function saveTicks(ticks: readonly Tick[]) {\n  // [{ row: "due", way: "mail", isOn: false }]\n  return await saveNotifications(ticks);\n}',
    },
    {
      text: "Every email should lead to the row it came from: the `id` of a row is its address. Whoever follows the link lands on that tick.",
      code: 'const href = "https://tolmere.example/settings/notifications#due";',
    },
    {
      text: "`locks` names what can't be turned off, with the reason. Don't leave such email out of the table: people look for it there.",
      code: 'locks={[{ row: "sign-in", way: "mail", reason: "Always on, so that nobody gets into your account unnoticed." }]}',
    },
    {
      text: "A way that isn't set up yet is `disabled` and says what to do. What was ticked for it stays.",
      code: '{ id: "phone", label: "Phone", disabled: true, reason: <Link href="/apps">Get the app</Link> }',
    },
    {
      text: "`pause` gets the id out of `pauses` and gives back until when, as your server knows the clock of whoever asked. Let mail that can't be turned off through all the same.",
      code: 'return { ok: true, data: { until: "2026-06-19T08:00:00Z" } };',
    },
    {
      text: "The browser is asked only after a press, and after a line that says why: a no is for good. In `onBrowserAllowed` fetch its push subscription and send it to your server. `hasBrowser={false}` takes the panel out.",
    },
    {
      text: "Pass `bouncedSince` when mail comes back. Nothing else on this page would tell people that they don't get what they ticked.",
      code: 'bouncedSince="2026-06-16T07:00:00Z"',
    },
    {
      text: "The times are typed, so they have a button of their own, and leaving with new ones asks first. A switch that is off keeps its times.",
    },
  ],
  accessibility:
    "Each tick is named by its way and its row: “Mail: Somebody mentions me”. A tick that can't be changed takes the focus and says why. Saving is silent; what fails is said, and stands in its row. After a pause begins or ends the focus is on the title, which says until when in full words.",
  motion:
    "A small sign turns beside a tick while it is being saved, and stands still for people who ask for less motion.",
} as const satisfies Item;
