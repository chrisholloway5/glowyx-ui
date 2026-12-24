import {
  DonutChart,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

const projects = [
  { name: "Website", done: 18, doing: 5, open: 7 },
  { name: "Mobile app", done: 6, doing: 9, open: 21 },
  { name: "Price list", done: 11, doing: 1, open: 0 },
];

export default function DonutChartSmall() {
  return (
    <Table className="max-w-md" aria-label="Tasks by project">
      <TableHeader>
        <TableRow>
          <TableHead className="w-20">Tasks</TableHead>
          <TableHead>Project</TableHead>
          <TableHead className="text-end">Open</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {projects.map(({ name, done, doing, open }) => (
          <TableRow key={name}>
            <TableCell>
              <DonutChart
                data={[
                  { state: "Done", tasks: done },
                  { state: "In work", tasks: doing },
                  { state: "Open", tasks: open },
                ]}
                index="state"
                series={{ key: "tasks", label: "Tasks" }}
                label={`Tasks of ${name}`}
                colors={["var(--chart-1)", "var(--chart-3)", "var(--muted-foreground)"]}
                thickness="thin"
                size="sm"
                legend="none"
                locale="en-US"
                className="w-16"
              />
            </TableCell>
            <TableCell>{name}</TableCell>
            <TableCell className="text-end tabular-nums">{open}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
