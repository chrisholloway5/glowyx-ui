import {
  NumberText,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

const stations = [
  { name: "Harbour", visitors: 18420, change: 0.126, wait: 4.25 },
  { name: "Old Town", visitors: 9310, change: -0.043, wait: 11.5 },
  { name: "University", visitors: 24105, change: 0, wait: 6 },
  { name: "Airport", visitors: null, change: null, wait: null },
];

export default function NumberTextTable() {
  return (
    <Table aria-label="Stations in May" className="max-w-xl">
      <TableHeader>
        <TableRow>
          <TableHead>Station</TableHead>
          <TableHead className="text-end">Visitors</TableHead>
          <TableHead className="text-end">Change</TableHead>
          <TableHead className="text-end">Wait</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {stations.map(({ name, visitors, change, wait }) => (
          <TableRow key={name}>
            <TableHead scope="row" className="font-normal text-foreground">
              {name}
            </TableHead>
            <TableCell className="text-end">
              <NumberText value={visitors} />
            </TableCell>
            <TableCell className="text-end">
              <NumberText value={change} percent signed decimals={1} />
            </TableCell>
            <TableCell className="text-end">
              <NumberText value={wait} unit="minute" decimals={1} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
