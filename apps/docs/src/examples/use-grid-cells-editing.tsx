"use client";

import {
  type CellPosition,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useGridCells,
} from "glowyx-ui";
import { useState } from "react";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const people = ["Ines", "Tomasz", "Yuki"];
const start = [
  ["8", "8", "6", "8", "5"],
  ["", "7.5", "7.5", "7.5", "7.5"],
  ["4", "4", "", "4", "4"],
];

export default function UseGridCellsEditing() {
  const [hours, setHours] = useState(start);
  const [edit, setEdit] = useState<(CellPosition & { text: string }) | null>(null);
  const { gridProps, cellProps, focus } = useGridCells({
    rowCount: people.length,
    columnCount: days.length,
    // A letter begins a new text, Enter and F2 go on with the old one.
    onEdit: ({ row, column }, firstKey) =>
      setEdit({ row, column, text: firstKey ?? hours[row]?.[column] ?? "" }),
  });

  const save = () => {
    if (!edit) return;
    const text = edit.text.trim().replace(",", ".");
    // What is no number of hours is dropped, and the old one stays.
    if (text === "" || (Number(text) >= 0 && Number(text) <= 24)) {
      setHours(
        hours.map((all, row) =>
          all.map((old, column) => (row === edit.row && column === edit.column ? text : old)),
        ),
      );
    }
    setEdit(null);
  };

  return (
    <Table
      {...gridProps}
      lines="grid"
      surface="card"
      className="min-w-md table-fixed"
      containerClassName="max-w-lg"
    >
      <TableCaption>Hours this week</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead className="w-24">Name</TableHead>
          {days.map((day) => (
            <TableHead key={day} numeric>
              {day}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {people.map((name, row) => (
          <TableRow key={name}>
            <TableHead scope="row">{name}</TableHead>
            {days.map((day, column) => (
              <TableCell
                key={day}
                numeric
                {...cellProps({ row, column })}
                onDoubleClick={() => setEdit({ row, column, text: hours[row]?.[column] ?? "" })}
                className="relative h-10 focus:outline-2 focus:-outline-offset-2 focus:outline-ring"
              >
                {edit?.row === row && edit.column === column ? (
                  <input
                    // biome-ignore lint/a11y/noAutofocus: somebody has just asked to write here
                    autoFocus
                    inputMode="decimal"
                    aria-label={`${name}, ${day}, hours`}
                    value={edit.text}
                    onChange={(event) => setEdit({ ...edit, text: event.target.value })}
                    onBlur={save}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") focus({ row: row + 1, column });
                      if (event.key === "Escape") {
                        // Taken: the grid would go back to the cell, and that saves.
                        event.preventDefault();
                        setEdit(null);
                      }
                    }}
                    className="absolute inset-0 w-full bg-background px-3 text-end text-base tabular-nums outline-2 -outline-offset-2 outline-ring md:text-sm"
                  />
                ) : (
                  hours[row]?.[column]
                )}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
