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
      text: "Give it `alerts`, `me`, `people` and `actions`. An action may answer with a promise. Refuse all with `{ ok: false, message }`, or some with `{ ok: true, data }` and a reason for each id. After 30 seconds without an answer the page says that nobody knows.",
      code: "<AlertInbox\n  alerts={alerts}\n  updatedAt={heardAt}\n  me={user}\n  people={team}\n  actions={{ take, give, sleep, close, reopen }}\n  fresh={notLoadedYet}\n  onShowFresh={loadNew}\n/>",
    },
    {
      text: "Each action gets the rows as the reader saw them as its second argument, so that your server can refuse what has changed since. Without `actions` alarms can only be read, and without `people` nobody can give one.",
    },
    {
      text: "Alarms with the same `key` are one row, so two hundred in a minute are one line that counts. Its `sources` name where they came from.",
    },
    {
      text: "Rows keep their places. New alarms wait behind a button above the list, and a second button sorts by severity again. `fresh` adds the number of those your server holds back: load them in `onShowFresh`.",
    },
    {
      text: "Pass `updatedAt`. After five minutes without news, or `staleAfter`, the page says that the list is old, and no longer that nothing is on fire.",
    },
    {
      text: "The open alarm stands in the address as `alarm`, so that a link leads to it. Put a `prefix` before the name, hand your page's `searchParams` on as `address`, and pass `navigate` if you have a router of your own.",
    },
    {
      text: "Change `causes` and `sleeps`, or their words in `alert-inbox-data.tsx`.",
    },
  ],
  accessibility:
    "The list is one stop of Tab: arrows move, Enter opens and Shift with Space chooses. Single letters act only after they are switched on. Critical new alarms are said by name and the others counted, and in a storm none is left out. Each severity has a shape and a word. When somebody else closes what has the focus, the focus stays in the inbox.",
} as const satisfies Item;
