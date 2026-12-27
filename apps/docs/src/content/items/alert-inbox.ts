import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "alert-inbox",
  title: "Alert Inbox",
  description: "Alarms as they come in: gathered, taken over, put to sleep, closed with a cause.",
  category: "app-templates",
  family: "dashboards-technical",
  keywords: ["alerts", "alarm list", "on-call", "incident triage", "monitoring inbox"],
  makeItYours: [
    {
      text: "Give it `alerts`, `me`, `people` and `actions`. Each action may answer with a promise: the buttons wait for it, and a refusal is said with its reason.",
      code: "<AlertInbox\n  alerts={alerts}\n  me={user}\n  people={team}\n  actions={{ take, give, sleep, close, reopen }}\n  fresh={notLoadedYet}\n  onShowFresh={loadNew}\n/>",
    },
    {
      text: "Alarms with the same `key` are one row, so two hundred in a minute are one line that counts.",
    },
    {
      text: "New alarms in `alerts` wait behind a button above the list, so nothing moves under the pointer. `fresh` adds those your server holds back.",
    },
    {
      text: "Change `causes` and `sleeps`, or their words in `alert-inbox-data.tsx`.",
    },
  ],
  accessibility:
    "The list is one stop of Tab: arrows move, Enter opens and Shift with Space chooses. Single letters act only after they are switched on. Critical new alarms are said by name and the others counted. Each severity has a shape and a word.",
} as const satisfies Item;
