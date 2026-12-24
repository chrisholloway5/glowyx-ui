"use client";

import { BarChart, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "glowyx-ui";
import { useState } from "react";

const tickets = [
  { id: "T-418", team: "Billing", subject: "Invoice shows the old address" },
  { id: "T-421", team: "Access", subject: "Password mail doesn't arrive" },
  { id: "T-422", team: "Billing", subject: "Charged twice in November" },
  { id: "T-425", team: "Delivery", subject: "Parcel stuck at the depot" },
  { id: "T-430", team: "Access", subject: "Second factor lost with the phone" },
  { id: "T-431", team: "Billing", subject: "VAT number is refused" },
];
const teams = ["Billing", "Access", "Delivery"].map((team) => ({
  team,
  open: tickets.filter((ticket) => ticket.team === team).length,
}));

export default function BarChartPick() {
  const [team, setTeam] = useState<string | null>("Access");
  const shown = tickets.filter((ticket) => team === null || ticket.team === team);

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <BarChart
        data={teams}
        index="team"
        series={[{ key: "open", label: "Open tickets" }]}
        label="Open tickets by team"
        value={team}
        onValueChange={setTeam}
        size="sm"
        locale="en-US"
      />
      <Table aria-label="Open tickets">
        <TableHeader>
          <TableRow>
            <TableHead>Ticket</TableHead>
            <TableHead>Subject</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {shown.map((ticket) => (
            <TableRow key={ticket.id}>
              <TableCell>{ticket.id}</TableCell>
              <TableCell>{ticket.subject}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
