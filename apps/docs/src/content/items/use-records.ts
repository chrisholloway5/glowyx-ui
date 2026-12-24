import type { RecordsModel, UseRecordsOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseRecordsOptions<unknown>> = {
  rows: {
    type: "readonly Row[]",
    description:
      "The rows from the server, from any query library. New ones replace what is under the unfinished changes.",
  },
  getId: { type: "(row: Row) => string", description: "The id of a row." },
  onSave: {
    type: "(change, { signal }) => void | Row[] | Promise<void | Row[]>",
    description:
      "Sends a change: { id, kind, ids, patch, rows }. When it rejects, the change is put back. Return the saved rows if the server has more to say, such as a new row's id. Without it everything stays in memory.",
  },
  onChange: {
    type: "(change: RecordsChange) => void",
    description: "Called when a change is made, saved, refused or undone: the place for a toast.",
  },
};

const rows: PropDocs<RecordsModel<unknown>> = {
  rows: {
    type: "readonly Row[]",
    description: "The rows to draw: the server's, with the changes over them.",
  },
  add: {
    type: "(row: Row, options?: { at?: number }) => string",
    description:
      "Adds a row at the end, or before the one that is at that place now. Returns the change's id, as update and remove do.",
  },
  update: {
    type: "(ids: string | string[], patch: Partial<Row>) => string",
    description: "Changes one row or several.",
  },
  remove: {
    type: "(ids: string | string[]) => string",
    description: "Removes one row or several.",
  },
  undo: {
    type: "(changeId: string) => boolean",
    description:
      "Reverses one change and leaves the later ones. false when there is nothing left to reverse, such as when the row has gone.",
  },
  isPending: {
    type: "(id: string) => boolean",
    description: "Whether a change to the row is on its way.",
  },
  errorOf: {
    type: "(id: string) => unknown",
    description:
      "What onSave threw for the row's last change, until it is sent again, forgotten or replaced by another change. undefined without one.",
  },
  retry: { type: "(id: string) => void", description: "Sends what was refused once more." },
  dismiss: { type: "(id: string) => void", description: "Forgets what was refused." },
  currentId: {
    type: "(id: string) => string",
    description:
      "The id that a row has now: the server's for one that was added, else the same. For an open panel or a tick.",
  },
  keyOf: {
    type: "(id: string) => string",
    description:
      "The first id of a row, for React's key. It doesn't change when the server's id comes.",
  },
  lastChange: {
    type: "RecordsChange | null",
    description:
      "The change that was last made, saved, refused or undone: { id, kind, ids, status, error, undoes }.",
  },
};

export default {
  kind: "hook",
  id: "use-records",
  title: "useRecords",
  description: "Changes a list at once, sends each change, and puts it back when that fails.",
  category: "hooks",
  keywords: ["optimistic update", "undo", "rollback", "mutation", "CRUD", "useOptimistic"],
  imports: ["Button", "useRecords"],
  usage:
    'export function Tasks({ tasks }: { tasks: { id: string; title: string }[] }) {\n  const { rows, remove, isPending } = useRecords({\n    rows: tasks,\n    getId: (task) => task.id,\n    onSave: async ({ ids }) => {\n      const answer = await fetch("/api/tasks?ids=" + ids, { method: "DELETE" });\n      if (!answer.ok) throw new Error("The task couldn\'t be removed");\n    },\n  });\n\n  return (\n    <ul>\n      {rows.map((task) => (\n        <li key={task.id} aria-busy={isPending(task.id)}>\n          {task.title} <Button onClick={() => remove(task.id)}>Remove</Button>\n        </li>\n      ))}\n    </ul>\n  );\n}',
  clientUsage: true,
  examples: ["use-records-basic", "use-records-adding"],
  exampleTitles: {
    "use-records-basic": "Failing and undoing",
    "use-records-adding": "A new row's id",
  },
  notes: [
    {
      id: "refetching",
      title: "With a query library",
      text: "Pass its rows, and ask for new ones after a save. A change stays over them until they have it, so nothing jumps back while an older answer comes in. When a row differs from what it was at the time of the save, the server's word counts.",
      code: 'const { data = none } = useQuery(tasksQuery);\nconst records = useRecords({\n  rows: data,\n  getId: (task) => task.id,\n  onSave: async (change, { signal }) => {\n    const saved = await sendChange(change, signal);\n    queryClient.invalidateQueries({ queryKey: ["tasks"] });\n    return saved;\n  },\n});',
    },
    {
      id: "order",
      title: "What is sent when",
      text: "Changes to one row go one after another, those to different rows side by side. A save that has begun goes on when the list leaves the page. Every change has an `id`: send it along if your server can ignore a change that it has already had.",
    },
    {
      id: "adding",
      title: "Adding a row",
      text: "Give the new row an id of its own, such as `crypto.randomUUID()`. If the server gives it another one, return the saved row from `onSave`: `rows` then has the server's id, `currentId` leads from the old to the new one, and `keyOf` keeps the row's place in React, so that the focus stays in it.",
    },
    {
      id: "failing",
      title: "When saving fails",
      text: "`onSave` has to reject: `fetch` doesn't by itself when the server answers with an error. Only that change is put back. An added row leaves the list then, with its text still kept for `retry`, so offer that outside the row, such as in a toast from `onChange`.",
    },
    {
      id: "undo",
      title: "Undo",
      text: "`undo` sends the opposite as a change of its own, with `undoes` in it. An update that is still on its way is aborted first, through `signal`. For an added or a removed row it waits for the answer, because only that says whether there is something to reverse. The last 100 changes can be undone.",
    },
  ],
  signature: "useRecords<Row>(options: UseRecordsOptions<Row>): RecordsModel<Row>",
  parameters: {
    "options.rows": options.rows,
    "options.getId": options.getId,
    "options.onSave": options.onSave,
    "options.onChange": options.onChange,
  },
  returns: {
    type: "RecordsModel<Row>",
    description: "The rows, and all that can be done with them.",
    rows,
  },
  accessibility:
    "Say in words that a change failed, at the row and in a live region or a toast. A removed row takes the focus with it: move it to the next row, or to the list's heading when none is left.",
  size: {
    limit: 3500,
    why: "It keeps the order of saves, puts back single changes and undoes them while others go on.",
  },
} as const satisfies Item;
