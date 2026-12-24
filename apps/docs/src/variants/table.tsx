import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type table from "../content/items/table.ts";

export default function TableVariant({
  size,
  lines,
  stripes,
  surface,
}: CombinationOf<typeof table>) {
  return (
    <Table
      aria-label={`${size}, lines ${lines}, stripes ${stripes}, ${surface}`}
      size={size}
      lines={lines}
      stripes={stripes === "on"}
      surface={surface}
    >
      <TableHeader>
        <TableRow>
          <TableHead>Room</TableHead>
          <TableHead numeric>Seats</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Birch</TableCell>
          <TableCell numeric>6</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>Alder</TableCell>
          <TableCell numeric>12</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}
