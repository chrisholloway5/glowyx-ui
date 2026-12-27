import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "settings-plans",
  category: "app-templates",
  family: "settings-billing",
  title: "Change Plan",
  description: "The plans from inside the app, with today's sum before anything changes.",
  keywords: [
    "change plan",
    "upgrade",
    "downgrade",
    "seats",
    "proration",
    "subscription",
    "billing period",
    "due today",
  ],
  makeItYours: [
    {
      text: "Pass your plans, what somebody has now and `actions`. Without `actions` the section says that it is a sample.",
      code: '"use client";\n\n<SettingsPlans\n  plans={plans}\n  current={{ plan: "studio", period: "month", seats: 9 }}\n  people={9}\n  actions={{ quote, change }}\n/>',
    },
    {
      text: "`quote` works out on your server what a choice costs, line by line. The section adds nothing up itself, so that the sum on the button is the one that is charged.",
      code: 'const quote = async (choice, { signal }) => {\n  const answer = await fetch("/api/quote", {\n    method: "POST",\n    body: JSON.stringify(choice),\n    signal,\n  });\n  if (!answer.ok) throw new Error("No sum");\n  return answer.json();\n};',
    },
    {
      text: "`change` gets the sum that was shown and a `key`. Hand the key on to your payment provider: when no answer came and somebody presses again, it is the same. Give the section a name in `keepAs` that has the id of the workspace in it, such as `plan-7`, and it is the same after a reload too. In another tab it is a new one, so the key alone doesn't keep anybody from paying twice. Begin one change at a time for each workspace, and work the sum out anew: once a change has gone through, the same choice costs something else.",
      code: 'const { count } = await db.workspace.updateMany({\n  where: { id, isChanging: false },\n  data: { isChanging: true },\n});\nif (count === 0) return { ok: false, message: "A change is under way already." };\nif ((await quoteFor(id, order)).dueNow !== order.dueNow) {\n  return { ok: false, message: "The sum has changed. Please look at it again." };\n}',
    },
    {
      text: "A smaller plan starts when the time that is paid for is over: give that day as `startsAt`. What is over its limits goes into `over`, each with the page on which it is cleared. There is no button until that is done.",
      code: 'over: [{ text: "9 people, and Starter holds 5", action: "Remove people", href: "/settings/members" }],',
    },
    {
      text: "Load `current` again after a change and when somebody comes back to the page. What they have chosen stays, and the sum is asked for again. For a plan that isn't sold any more, give its `name` with it.",
      code: 'current={{ plan: "early", name: "Early bird", period: "year", seats: 9 }}',
    },
    {
      text: "Pass a change that hasn't started yet as `coming`. It can be taken back by choosing the present plan.",
      code: 'coming={{ plan: "starter", period: "month", seats: 5, date: "2026-07-15" }}',
    },
  ],
  keyboard: [{ keys: "Arrow keys", action: "Chooses another plan, or one person more or less." }],
  accessibility:
    "The plans are a group of radio buttons, and the present one says so in its name. A new sum is read out once, after a pause. What another plan has less is a list in words and not only struck through. After a change the focus goes to the title, and what was done stands below it.",
  motion: "None of its own.",
} as const satisfies Item;
