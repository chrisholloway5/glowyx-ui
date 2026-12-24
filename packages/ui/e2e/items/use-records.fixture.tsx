import { useRecords } from "glowyx-ui";
import { useState } from "react";

/** A row that gets another id from the server while somebody types in it. */
export function Adding() {
  const [rooms] = useState([{ id: "R-1", name: "Library" }]);
  const { rows, add, update, keyOf } = useRecords({
    rows: rooms,
    getId: (room) => room.id,
    onSave: async ({ kind, rows }) => {
      if (kind !== "add") return;
      await new Promise((resolve) => setTimeout(resolve, 600));
      return rows.map((row) => ({ ...row, id: "R-2" }));
    },
  });
  return (
    <>
      <button type="button" onClick={() => add({ id: "new", name: "" }, { at: 0 })}>
        Add
      </button>
      {rows.map((room) => (
        <input
          key={keyOf(room.id)}
          aria-label={room.id}
          value={room.name}
          onChange={(event) => update(room.id, { name: event.target.value })}
        />
      ))}
    </>
  );
}
