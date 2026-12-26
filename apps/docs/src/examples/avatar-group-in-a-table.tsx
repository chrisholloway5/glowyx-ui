import {
  AvatarGroup,
  AvatarGroupMore,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

const ana = { name: "Ana López", detail: "Engineer", href: "#ana" };
const ben = { name: "Ben Okafor", detail: "Engineer", href: "#ben" };
const chloe = { name: "Chloé Martin", detail: "Designer", href: "#chloe" };
const dev = { name: "Dev Patel", detail: "Writer", href: "#dev" };
const elif = { name: "Elif Yılmaz", detail: "Researcher", href: "#elif" };

const tasks = [
  { name: "New checkout", people: [ana, ben, chloe, dev, elif] },
  { name: "Search on phones", people: [chloe, dev] },
  { name: "Help pages", people: [] },
  { name: "Faster start", people: [ben, elif, ana] },
];

export default function AvatarGroupInATable() {
  return (
    <Table aria-label="Tasks">
      <TableHeader>
        <TableRow>
          <TableHead>Task</TableHead>
          <TableHead>Assigned to</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tasks.map((task) => (
          <TableRow key={task.name}>
            <TableCell className="font-medium">{task.name}</TableCell>
            <TableCell>
              <AvatarGroup
                label={`Assigned to ${task.name}`}
                people={task.people}
                max={3}
                size="sm"
                more={<AvatarGroupMore listLabel={task.name} />}
                emptyLabel="Nobody yet"
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
