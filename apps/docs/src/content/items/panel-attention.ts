import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "panel-attention",
  category: "app-templates",
  family: "dashboard-basics",
  title: "Needs You Now",
  description: "What has to be dealt with today, worst first, each with its next step and an Undo.",
  keywords: [
    "alerts",
    "to do",
    "tasks",
    "action items",
    "notifications",
    "triage",
    "inbox",
    "snooze",
  ],
  makeItYours: [
    {
      text: "The rows are `items`. Write each `title` as one whole sentence that says what is wrong, and give it the time at which that began. The panel puts them in order: by `urgency`, then the one that has waited longest.",
      code: `{
  id: "order-1180",
  title: "Order 1180 leaves at 14:00 and isn't packed",
  since: "2026-06-18T12:20:00Z",
  urgency: "now",
  action: { label: "Pack it", name: "Pack order 1180" },
}`,
    },
    {
      text: "`onAct`, `onLater` and `onDismiss` do the work on your server, and `onUndo` takes it back. While a promise that they return is on its way the button works. If it fails or comes back with `{ ok: false, message }`, the row stays and says so. What you leave out isn't offered.",
      code: `<PanelAttention
  items={items}
  onAct={(id) => post("/tasks/done", { id })}
  onLater={(id, until) => post("/tasks/later", { id, until })}
  onUndo={(id) => post("/tasks/open", { id })}
/>`,
    },
    {
      text: "Hand it a new list whenever you have one. Rows that are new wait behind a button, one that somebody else has done says so, and nothing moves under the pointer. Something that comes up again needs a later `since`.",
    },
    {
      text: "`blocked` says why the person who is signed in can't do the next step, in the place of its button: \"Only Ines can approve refunds\". Leave out rows that don't concern them at all.",
    },
    {
      text: "Where the same is wrong with several things, make it one row and name them in `objects`. Ten rows that say the same are how a list stops being read.",
    },
    {
      text: "Give `checkedAt`. With nothing left to do, the panel shrinks to one line that says when it last looked, and a list that could not be loaded reads differently.",
    },
    {
      text: "Set `now` to `null` in the data file for the real clock. Without `timeZone`, the choices such as Tomorrow at 8 go by the visitor's.",
    },
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Goes through the rows: the sentence if it is a link, its next step, its menu.",
    },
    {
      keys: "Enter or Space",
      action:
        "Does the next step. The focus then goes to the next row, and not to its button, so that a second press does nothing unread.",
    },
    { keys: "Arrow keys", action: "Move in the menu of a row." },
  ],
  accessibility:
    'A list named by its title, in a card that is no landmark. Each row begins with a word for its urgency, and its buttons are named with their object, such as "Send a reminder about bike 14". When a row is handled a screen reader says what became of it and how many are left. New rows are counted aloud, at most once a minute. An Undo stays as long as the pointer is in the list or the focus is on it, and after that it stands under "You handled 3".',
  motion:
    "None: a handled row leaves without one, eight seconds after the pointer has left the list.",
} as const satisfies Item;
