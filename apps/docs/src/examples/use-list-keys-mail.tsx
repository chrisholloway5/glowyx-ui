"use client";

import { Checkbox, useListKeys } from "glowyx-ui";
import { useRef, useState } from "react";

const mail = [
  { id: "1", from: "Noor Haddad", subject: "Draft of the price page" },
  { id: "2", from: "Tomas Lind", subject: "Lunch on Friday" },
  { id: "3", from: "Ama Mensah", subject: "Two questions about the help articles" },
  { id: "4", from: "Jonas Weber", subject: "Room for the workshop" },
];

const CELL =
  "px-2 py-2 align-middle focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset";

export default function UseListKeysMail() {
  const [rows, setRows] = useState(mail);
  const [opened, setOpened] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const list = useListKeys({
    ids: rows.map((row) => row.id),
    columns: ["pick", "from", "subject"],
    label: "Inbox",
    onOpen: (id) => setOpened(rows.find((row) => row.id === id)?.subject ?? ""),
    actions: [
      {
        key: "e",
        label: "Archive",
        run: (ids) => {
          setRows((before) => before.filter((row) => !ids.includes(row.id)));
          setSelected((before) => before.filter((id) => !ids.includes(id)));
        },
      },
    ],
    selected,
    onSelectedChange: setSelected,
    emptyFocus: heading,
  });

  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <h3 ref={heading} className="font-semibold">
        Inbox
      </h3>
      {rows.length === 0 ? (
        <p className="text-muted-foreground text-sm">All archived.</p>
      ) : (
        <table {...list.listProps} className="w-full text-sm">
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                {...list.rowProps(row.id)}
                className="border-border border-b aria-selected:bg-muted"
              >
                <td {...list.cellProps(row.id, "pick")} className={CELL}>
                  <Checkbox
                    aria-label={`Choose the email from ${row.from}`}
                    checked={selected.includes(row.id)}
                    onCheckedChange={(on) =>
                      setSelected((before) =>
                        on ? [...before, row.id] : before.filter((each) => each !== row.id),
                      )
                    }
                  />
                </td>
                <td {...list.cellProps(row.id, "from")} className={CELL}>
                  {row.from}
                </td>
                <td {...list.cellProps(row.id, "subject")} className={`${CELL} break-words`}>
                  {row.subject}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="text-muted-foreground text-sm">
        Arrows move, Enter opens, Shift and Space choose, E archives.
      </p>
      <p role="status" className="text-sm">
        {opened && `Opened: ${opened}`}
      </p>
    </div>
  );
}
