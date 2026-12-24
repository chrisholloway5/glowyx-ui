import {
  ProgressRing,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

const teams = [
  { team: "Support", closed: 184, goal: 200 },
  { team: "Sales", closed: 61, goal: 50 },
  { team: "Onboarding", closed: 9, goal: 30 },
];

export default function ProgressRingTable() {
  return (
    <Table className="max-w-md" aria-label="Tickets closed this week">
      <TableHeader>
        <TableRow>
          <TableHead className="w-16">Goal</TableHead>
          <TableHead>Team</TableHead>
          <TableHead className="text-end">Closed</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {teams.map(({ team, closed, goal }) => (
          <TableRow key={team}>
            <TableCell>
              <ProgressRing
                label={`Goal of ${team}`}
                rings={[{ id: team, label: "Tickets", value: closed, goal }]}
                size="sm"
                thickness="thick"
                legend="none"
                locale="en-US"
              />
            </TableCell>
            <TableCell>{team}</TableCell>
            <TableCell className="text-end tabular-nums">
              {closed} of {goal}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
