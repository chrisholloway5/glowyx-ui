"use client";

import {
  Button,
  ShortcutsHelp,
  ShortcutsHelpContent,
  ShortcutsHelpTrigger,
  Switch,
  useListKeys,
} from "glowyx-ui";
import { Check, Circle } from "lucide-react";
import { useId, useState } from "react";

const tasks = [
  { id: "a", title: "Send the invoice to the printer" },
  { id: "b", title: "Book the train to Leeds" },
  { id: "c", title: "Answer the two new reviews" },
];

const CELL =
  "px-2 py-2 align-middle focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset";

export default function UseListKeysWithActions() {
  const [done, setDone] = useState<string[]>([]);
  // Single letters get in the way of people who speak to their computer, so they can be turned off.
  const [single, setSingle] = useState(true);
  const switchId = useId();
  const list = useListKeys({
    ids: tasks.map((task) => task.id),
    columns: ["state", "title"],
    label: "Tasks",
    letters: single ? "page" : false,
    actions: [
      {
        key: "d",
        label: "Mark as done",
        run: (ids) => setDone((before) => [...new Set([...before, ...ids])]),
      },
      {
        key: "u",
        label: "Mark as open",
        run: (ids) => setDone((before) => before.filter((id) => !ids.includes(id))),
      },
    ],
  });
  const chosen = list.selected.length > 0 ? list.selected : list.current ? [list.current] : [];

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <table {...list.listProps} className="w-full text-sm">
        <tbody>
          {tasks.map((task) => (
            <tr
              key={task.id}
              {...list.rowProps(task.id)}
              // The letters act on this row from anywhere, so it has to be seen without the focus.
              className="border-border border-b aria-selected:bg-muted aria-selected:font-semibold data-current:outline-1 data-current:outline-ring data-current:-outline-offset-1"
            >
              <td {...list.cellProps(task.id, "state")} className={`${CELL} w-10`}>
                {done.includes(task.id) ? (
                  <Check role="img" aria-label="Done" className="size-4" />
                ) : (
                  <Circle role="img" aria-label="Open" className="size-4" />
                )}
              </td>
              <td {...list.cellProps(task.id, "title")} className={`${CELL} break-words`}>
                {task.title}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={() => setDone([...new Set([...done, ...chosen])])}>
          Mark as done
        </Button>
        <ShortcutsHelp hotkey={single ? "?" : null}>
          <ShortcutsHelpTrigger showOnTouch render={<Button variant="ghost" />} />
          <ShortcutsHelpContent groups={[{ title: "Tasks", items: list.help }]} />
        </ShortcutsHelp>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <Switch id={switchId} checked={single} onCheckedChange={setSingle} />
        <label htmlFor={switchId}>Single-letter shortcuts</label>
      </div>
    </div>
  );
}
