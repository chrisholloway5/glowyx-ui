"use client";

import { Button, Input, useRecords } from "glowyx-ui";
import { useRef, useState } from "react";

interface Room {
  id: string;
  name: string;
}

// Stands in for your server, which gives each new room a number.
let last = 2;
const save = async (rooms: Room[]) => {
  await new Promise((resolve) => setTimeout(resolve, 1200));
  return rooms.map((room) => ({ ...room, id: `R-${++last}` }));
};

const start: Room[] = [
  { id: "R-1", name: "Library" },
  { id: "R-2", name: "Workshop" },
];

export default function UseRecordsAdding() {
  const [rooms] = useState(start);
  const added = useRef<string>(undefined);
  const { rows, add, update, keyOf, isPending } = useRecords({
    rows: rooms,
    getId: (room) => room.id,
    onSave: ({ kind, rows }) => (kind === "add" ? save(rows) : undefined),
  });

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <ul className="grid gap-2">
        {rows.map((room) => (
          // The id changes when the room is saved. The key doesn't, so the focus stays in the field.
          <li key={keyOf(room.id)} className="flex items-center gap-3">
            <Input
              aria-label="Name of the room"
              value={room.name}
              onChange={(event) => update(room.id, { name: event.target.value })}
              ref={(input) => {
                if (input && added.current === room.id) {
                  added.current = undefined;
                  input.focus();
                }
              }}
            />
            <span className="w-16 shrink-0 text-muted-foreground text-sm">
              {isPending(room.id) ? "Saving" : room.id}
            </span>
          </li>
        ))}
      </ul>
      <Button
        variant="outline"
        className="self-start"
        onClick={() => {
          const id = crypto.randomUUID();
          added.current = id;
          add({ id, name: "New room" });
        }}
      >
        Add a room
      </Button>
    </div>
  );
}
