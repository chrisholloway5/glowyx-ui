import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "dashboard-start",
  category: "app-templates",
  family: "dashboard-basics",
  title: "Start Page",
  description: "The first page after signing in: who waits, what is next, and where one left off.",
  keywords: ["home", "my day", "agenda", "inbox", "recent items", "shortcuts", "pinned", "welcome"],
  makeItYours: [
    {
      text: "`waiting` takes rows from every area of your app in one form, so a new area joins by handing in rows. They are put in order by the day they are due and then by age. Write `from` as a whole sentence that says who waits, and for what.",
      code: `{
  id: "offer-harp",
  title: "Offer for the harp",
  from: "Mira asks for your approval",
  since: "2026-06-17T15:20:00Z",
  due: "2026-06-18",
  href: "/offers/harp",
  action: { label: "Approve", name: "Approve the offer for the harp" },
}`,
    },
    {
      text: "`onDone` does the step on your server and `onUndo` takes it back. If the promise that `onDone` returns fails, or comes back with `{ ok: false, message }`, the row stays open and says so. A step that needs more than one press gets an `href` and leads there.",
      code: `<DashboardStart
  waiting={waiting}
  onDone={(id) => post("/tasks/done", { id })}
  onUndo={(id) => post("/tasks/open", { id })}
/>`,
    },
    {
      text: "Each part loads and fails by itself. Say how they are in `status`, and load one again in `onRetry`, which gets its name.",
      code: `<DashboardStart
  day={events}
  status={{ day: isLoading ? "loading" : "ready" }}
  onRetry={(part) => refetch(part)}
/>`,
    },
    {
      text: "Leave out on your server what this person may not see, in every list: what is handed in can be read in the page. Give something that was deleted `isGone`, or leave it out as well.",
    },
    {
      text: "`day` may hold more than today. Only what is on the person's own today is shown, by `timeZone` or by the browser. Pass `null` where no calendar is linked, and `calendar` leads to where that is done. The `end` of something that takes whole days is its last day: many calendars send the day after it.",
    },
    {
      text: "Pinned places and a closed notice last as long as the page does. Keep what `onPinsChange` and `onNoticeClose` hand you, and give it back as `pins` and `notice` at the next visit.",
    },
    {
      text: "Set `now` to `null` in the data file for the real clock.",
    },
  ],
  keyboard: [
    {
      keys: "Tab",
      action:
        "Goes through what waits, each row's link and then its step, and on through the parts in the order in which they stand.",
    },
    {
      keys: "Enter or Space",
      action:
        "Does the step of a row. The focus then goes to the next row, and not to its button, so that a second press does nothing unread.",
    },
    { keys: "Arrow keys", action: "Move in the menu of the button New." },
  ],
  accessibility:
    'The day is the one h1, or an h2 with `headingLevel`, and each part has a heading and a list. The link of a row says all of it: "Offer for the harp, Mira asks for your approval, yesterday, due today". Nothing takes the focus when the page opens. When a row is done a screen reader says how many are left. Places are pinned with a toggle and moved with two buttons, without dragging. The order is the same on every width, so the focus never jumps.',
  motion: "None. A done row stays where it is, struck through, until the page is opened again.",
} as const satisfies Item;
