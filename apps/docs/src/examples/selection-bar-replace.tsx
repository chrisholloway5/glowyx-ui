"use client";

import {
  Checkbox,
  Label,
  SelectionBar,
  SelectionBarAction,
  SelectionBarActions,
  SelectionBarClear,
  SelectionBarCount,
} from "glowyx-ui";
import { ArchiveIcon, MailOpenIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

const mails = [
  { id: 1, from: "Ana Silva", subject: "Slides for Thursday" },
  { id: 2, from: "Ben Okafor", subject: "Invoice for November" },
  { id: 3, from: "Chloé Martin", subject: "Lunch next week?" },
  { id: 4, from: "Dev Patel", subject: "Keys to the new office" },
];

export default function SelectionBarReplace() {
  const [inbox, setInbox] = useState(mails);
  const [read, setRead] = useState([2]);
  const [selected, setSelected] = useState<number[]>([]);

  function putAway() {
    setInbox(inbox.filter(({ id }) => !selected.includes(id)));
    setSelected([]);
  }

  return (
    <div className="w-full max-w-lg">
      <SelectionBar
        variant="replace"
        count={selected.length}
        total={inbox.length}
        onSelectAll={() => setSelected(inbox.map(({ id }) => id))}
        onClear={() => setSelected([])}
        head={
          <div className="flex h-10 items-center justify-between px-3 text-sm">
            <span className="font-medium">Inbox</span>
            <span className="text-muted-foreground">{inbox.length} messages</span>
          </div>
        }
      >
        <SelectionBarCount />
        <SelectionBarActions>
          <SelectionBarAction icon={<ArchiveIcon />} onClick={putAway}>
            Archive
          </SelectionBarAction>
          <SelectionBarAction
            icon={<MailOpenIcon />}
            onClick={() => {
              setRead([...read, ...selected]);
              setSelected([]);
            }}
          >
            Mark as read
          </SelectionBarAction>
          <SelectionBarAction icon={<Trash2Icon />} variant="destructive" onClick={putAway}>
            Delete
          </SelectionBarAction>
        </SelectionBarActions>
        <SelectionBarClear />
      </SelectionBar>
      <ul aria-label="Messages" className="min-h-48">
        {inbox.map(({ id, from, subject }) => (
          <li key={id} className="border-border border-b">
            <Label className="flex items-center gap-3 px-3 py-3 font-normal">
              <Checkbox
                checked={selected.includes(id)}
                onCheckedChange={(checked) =>
                  setSelected((now) => (checked ? [...now, id] : now.filter((one) => one !== id)))
                }
              />
              <span className={read.includes(id) ? "w-28 shrink-0" : "w-28 shrink-0 font-semibold"}>
                {from}
              </span>
              <span className="min-w-0 truncate text-muted-foreground">{subject}</span>
            </Label>
          </li>
        ))}
      </ul>
    </div>
  );
}
