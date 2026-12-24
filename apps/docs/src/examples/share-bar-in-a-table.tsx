import { ShareBar, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "glowyx-ui";

const projects = [
  { name: "Website", done: 14, started: 5, total: 24 },
  { name: "Mobile app", done: 9, started: 12, total: 40 },
  { name: "Handbook", done: 11, started: 0, total: 11 },
];

export default function ShareBarInATable() {
  return (
    <Table aria-label="Projects">
      <TableHeader>
        <TableRow>
          <TableHead>Project</TableHead>
          <TableHead>Tasks</TableHead>
          <TableHead className="w-1/2">Done and started</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {projects.map(({ name, done, started, total }) => (
          <TableRow key={name}>
            <TableCell>{name}</TableCell>
            <TableCell className="tabular-nums">
              {done} of {total}
            </TableCell>
            <TableCell>
              <ShareBar
                data={[
                  { state: "Done", tasks: done },
                  { state: "Started", tasks: started },
                ]}
                index="state"
                series={{ key: "tasks", label: "Tasks" }}
                total={total}
                restLabel="Open"
                size="sm"
                legend="none"
                label={`Tasks of ${name}`}
                locale="en-US"
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
