import { Button, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "glowyx-ui";

const stock = [
  { item: "Oat milk", left: 14 },
  { item: "Espresso beans", left: 6 },
  { item: "Paper cups", left: 480 },
  { item: "Lids", left: 455 },
];

export default function PresetDensityNested() {
  return (
    <div className="density-touch flex w-full max-w-md flex-col gap-4">
      <div className="flex flex-wrap gap-3">
        <Button>Take payment</Button>
        <Button variant="outline">Open drawer</Button>
      </div>
      {/* The till is made for fingers. The stock beside it is only read. */}
      <Table aria-label="Stock" className="density-compact">
        <TableHeader>
          <TableRow>
            <TableHead>Item</TableHead>
            <TableHead numeric>Left</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {stock.map(({ item, left }) => (
            <TableRow key={item}>
              <TableCell>{item}</TableCell>
              <TableCell numeric>{left}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
