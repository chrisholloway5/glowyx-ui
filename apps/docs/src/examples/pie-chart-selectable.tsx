"use client";

import { PieChart, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "glowyx-ui";
import { useState } from "react";

const teams = [
  { team: "Design", open: 9 },
  { team: "Product", open: 14 },
  { team: "Support", open: 6 },
];
const tasks = [
  { task: "Redraw the empty states", team: "Design", due: "12 May" },
  { task: "Plan the summer release", team: "Product", due: "14 May" },
  { task: "Answer the import questions", team: "Support", due: "14 May" },
  { task: "Check the new icons", team: "Design", due: "19 May" },
  { task: "Write the pricing page", team: "Product", due: "21 May" },
];

export default function PieChartSelectable() {
  const [team, setTeam] = useState<string | null>("Product");

  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <PieChart
        data={teams}
        index="team"
        series={{ key: "open", label: "Open tasks" }}
        value={team}
        onValueChange={setTeam}
        label="Open tasks by team"
        locale="en-US"
      />
      <Table aria-label={team ? `Next tasks of ${team}` : "Next tasks"}>
        <TableHeader>
          <TableRow>
            <TableHead>Task</TableHead>
            <TableHead>Due</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tasks
            .filter((row) => team === null || row.team === team)
            .map((row) => (
              <TableRow key={row.task}>
                <TableCell>{row.task}</TableCell>
                <TableCell>{row.due}</TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </div>
  );
}
