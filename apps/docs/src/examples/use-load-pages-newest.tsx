"use client";

import { Button, useLoadPages } from "glowyx-ui";
import { useRef } from "react";

interface Note {
  id: string;
  text: string;
}

const older: Note[] = [
  { id: "1", text: "The oven is mended" },
  { id: "2", text: "Ines brings the keys on Friday" },
];

export default function UseLoadPagesNewest() {
  const count = useRef(older.length);
  const { items, prepend, update, reload } = useLoadPages<Note>(
    "notes",
    async () => {
      await new Promise((resolve) => setTimeout(resolve, 600));
      return { items: older };
    },
    { getId: (note) => note.id },
  );
  const add = () => {
    count.current += 1;
    const id = String(count.current);
    prepend([{ id, text: `Note ${id}: the delivery has arrived` }]);
  };

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button onClick={add}>Add one on top</Button>
        <Button
          variant="outline"
          onClick={() => update("1", { text: "The oven is mended and tested" })}
        >
          Change the oldest
        </Button>
        <Button variant="outline" onClick={() => void reload()}>
          Load anew
        </Button>
      </div>
      <ul aria-label="Notes" aria-live="polite" className="flex min-h-12 flex-col gap-2 text-sm">
        {items.map((note) => (
          <li key={note.id}>{note.text}</li>
        ))}
      </ul>
    </div>
  );
}
