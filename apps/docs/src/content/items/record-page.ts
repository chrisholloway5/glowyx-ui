import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "record-page",
  category: "app-templates",
  family: "work-details",
  title: "Record Page",
  description:
    "One record on a page of its own: its state, tabs for what belongs to it, its facts at the side, and what can be done with it.",
  keywords: [
    "detail page",
    "entity page",
    "tabs",
    "history",
    "audit trail",
    "inline edit",
    "admin panel",
    "crud",
  ],
  makeItYours: [
    {
      text: "Pass `recordId` and `server`. `open` answers with the record, or says that it is missing: `unknown`, `deleted` or `denied`. The hours, services, papers and history are asked for one by one, each when somebody opens its tab. What you leave out of `save`, `move` and `remove` can't be done.",
      code: `const server = {
  open: (id, { signal }) => get(\`/api/machines/\${id}\`, signal),
  services: (id, { signal }) => get(\`/api/machines/\${id}/services\`, signal),
  save: (id, change, version) => patch(\`/api/machines/\${id}\`, { change, version }),
  // hours, papers, history, move and remove in the same way
};`,
    },
    {
      text: "The facts at the side are a list in `record-page-data.tsx`: `factGroups`. Each group is changed and saved by itself, and `save` gets only what was changed.",
    },
    {
      text: "`save` also gets the `version` that somebody has seen. When another person has changed one of the same facts since, save nothing and answer `{ record, isSaved: false }`: the form stays open, and says what stands there by now. The page can't see who was faster, so compare and save in one step on your server. `move` and `remove` get no version: refuse what no longer fits. The message of `{ ok: false, message }` or of an `Error` is shown word for word.",
    },
    {
      text: "What is written stays in its form when saving fails. After 30 seconds without an answer the page says that it isn't clear whether it was saved: your server may still do it. When the record is deleted meanwhile, or closed to that person, what they were writing stands below the message, to copy. While something isn't saved, a link and closing the tab ask first. Back inside your app doesn't, unless your router can hold it: then give it to `useLeaveGuard` in `record-page.tsx`.",
    },
    {
      text: "The open tab stands in the address, so a link and Back lead to it. Pass the query your server has as `address`, and the record as `first`, then the page is complete before its script runs.",
    },
    {
      text: "`withheld` names the facts that somebody may not see. They are not at the side, not in the head and not in the history. Your server has to leave them out of its answers too.",
    },
  ],
  accessibility:
    "The tabs are links in a landmark, with the current one marked. Each part says by itself that it is loading or has failed, and the others stay. A form gets the focus in its first field and gives it back to its button. When the record is deleted, the focus goes to the title that says so.",
  motion: "None. The small bar on top is just there once the title has scrolled away.",
} as const satisfies Item;
