import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "table-beside",
  category: "app-templates",
  family: "work-tables",
  title: "Table with Detail Panel",
  description:
    "A list whose chosen record opens beside it, to read and change one after another. On a phone it lies over the list.",
  keywords: [
    "master detail",
    "record panel",
    "side panel",
    "split view",
    "inline edit",
    "drawer",
    "admin panel",
    "crud",
  ],
  picture: { press: "Breaker" },
  makeItYours: [
    {
      text: "Pass `server`. `find` answers with one page of the list, `open` with a whole record, or null when there is none, and `save` changes a field of it. Without `save` everything can only be read.",
      code: `const server = {
  find: (query, { signal }) => post("/api/tools/find", query, signal),
  open: (id, { signal }) => get(\`/api/tools/\${id}\`, signal),
  save: (id, change, version) => post(\`/api/tools/\${id}\`, { change, version }),
};`,
    },
    {
      text: "`save` gets the `version` that somebody has seen. When another person has changed the same field since, save nothing and answer `{ record, isSaved: false }` with the record as it is now: the field then opens again with what was written and says what stands there by now. The page can't see who was faster, so compare and save in one step on your server. The message of `{ ok: false, message }` or of an `Error` is shown word for word.",
    },
    {
      text: "A field is saved when somebody leaves it. When that fails, what was written comes back into the field, or stands over the list once another record is open. After 30 seconds without an answer the page says that it isn't clear whether it was saved: your server may still do it. A link to another page and closing the tab ask while something isn't saved. Back out of the page doesn't, unless your router can hold it: then give it to `useLeaveGuard` in `table-beside.tsx`.",
    },
    {
      text: "The search, the filters, the sorting, the page and the open record stand in the address, so a link leads to the record beside its list. Pass the query your server has as `address`, and its rows as `first`.",
    },
    {
      text: "The columns are in `table-beside-columns.tsx`, with the room from which on each one is shown, and what the panel shows is in `table-beside-record.tsx`.",
    },
    {
      text: "`withheld` names what somebody may not see. It is in no column, filter or address, and not in the panel. Your server has to leave it out of its answers too.",
    },
  ],
  keyboard: [
    {
      keys: "Enter",
      action: "On a row opens its record. With Ctrl or Cmd it opens in another tab.",
    },
    { keys: "↑ ↓", action: "Go from one row to the next." },
    { keys: "Escape", action: "Closes the panel. The focus goes back to the row." },
  ],
  accessibility:
    "The panel is a region named by the record, and a dialog where it lies over the list. The focus goes to its title, and back to the row when it closes. The arrows in its head go to the record before and after, also on other pages, and say which one it is. The open row is marked as current.",
  motion:
    "None beside the list. As a drawer it slides in, and with reduced motion it is just there.",
} as const satisfies Item;
