import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

const fares = [
  { zone: "1", single: "£2.80", day: "£8.50" },
  { zone: "1 to 2", single: "£3.50", day: "£8.50" },
  { zone: "1 to 3", single: "£3.90", day: "£10.00" },
];

export default function PresetRadiusNested() {
  return (
    <Card className="corners-pill w-full max-w-md">
      <CardHeader>
        <CardTitle>Fares</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="corners-square">
          <Table aria-label="Fares" surface="card" lines="grid">
            <TableHeader>
              <TableRow>
                <TableHead>Zones</TableHead>
                <TableHead numeric>Single</TableHead>
                <TableHead numeric>Day</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fares.map(({ zone, single, day }) => (
                <TableRow key={zone}>
                  <TableHead scope="row">{zone}</TableHead>
                  <TableCell numeric>{single}</TableCell>
                  <TableCell numeric>{day}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <Button className="self-start">Buy a ticket</Button>
      </CardContent>
    </Card>
  );
}
