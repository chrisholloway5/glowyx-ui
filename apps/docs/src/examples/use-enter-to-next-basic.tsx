"use client";

import { Input, useEnterToNext } from "glowyx-ui";
import { useRef, useState } from "react";

interface Row {
  id: number;
  shelf: string;
  pieces: string;
}

export default function UseEnterToNextBasic() {
  const line = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState<Row[]>([{ id: 0, shelf: "A 14", pieces: "36" }]);
  const [shelf, setShelf] = useState("");
  const [pieces, setPieces] = useState("");

  useEnterToNext(line, {
    onLast: () => {
      if (shelf && pieces) {
        setRows([...rows, { id: rows.length, shelf, pieces }]);
        setShelf("");
        setPieces("");
      }
      line.current?.querySelector("input")?.focus();
    },
  });

  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <p className="text-muted-foreground text-sm">
        Enter goes on, and adds the line after the last field.
      </p>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-border border-b text-start">
            <th className="py-2 text-start font-medium">Shelf</th>
            <th className="py-2 text-end font-medium">Pieces</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-border border-b">
              <td className="py-2">{row.shelf}</td>
              <td className="py-2 text-end tabular-nums">{row.pieces}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div ref={line} className="grid grid-cols-2 gap-2">
        <Input
          aria-label="Shelf"
          placeholder="Shelf"
          enterKeyHint="next"
          value={shelf}
          onChange={(event) => setShelf(event.target.value)}
        />
        <Input
          aria-label="Pieces"
          placeholder="Pieces"
          inputMode="numeric"
          enterKeyHint="done"
          className="text-end"
          value={pieces}
          onChange={(event) => setPieces(event.target.value)}
        />
      </div>
    </div>
  );
}
