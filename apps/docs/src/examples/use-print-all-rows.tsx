"use client";

import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  usePrint,
} from "glowyx-ui";
import { useRef, useState } from "react";

const shifts = [
  ["Monday", "Amina", "8:00 to 14:00"],
  ["Tuesday", "Jonas", "8:00 to 14:00"],
  ["Wednesday", "Amina", "12:00 to 18:00"],
  ["Thursday", "Priya", "8:00 to 14:00"],
  ["Friday", "Jonas", "12:00 to 18:00"],
  ["Saturday", "Priya", "9:00 to 16:00"],
  ["Sunday", "Mateo", "9:00 to 13:00"],
];

export default function UsePrintAllRows() {
  const plan = useRef<HTMLDivElement>(null);
  const [all, setAll] = useState(false);
  // It waits until the other rows are drawn.
  const { print } = usePrint(plan, { title: "Shifts", onBefore: () => setAll(true) });
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div ref={plan}>
        <Table aria-label="Shifts this week">
          <TableHeader>
            <TableRow>
              <TableHead>Day</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shifts.slice(0, all ? undefined : 3).map(([day, name, time]) => (
              <TableRow key={day}>
                <TableHead scope="row" className="font-normal text-foreground">
                  {day}
                </TableHead>
                <TableCell>{name}</TableCell>
                <TableCell className="tabular-nums">{time}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setAll(!all)}>
          {all ? "Show three days" : "Show all seven days"}
        </Button>
        <Button onClick={() => print()}>Print the whole week</Button>
      </div>
    </div>
  );
}
