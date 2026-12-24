import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Truncate } from "glowyx-ui";

const orders = [
  { id: "4021", customer: "Maria Fernanda de Albuquerque e Castro", total: "€48.00" },
  { id: "4022", customer: "Jo Li", total: "€112.50" },
  { id: "4023", customer: "Friends of the Old Harbour Library", total: "€7.20" },
];

export default function TruncateTableCell() {
  return (
    <div className="w-full max-w-sm">
      <Table className="table-fixed">
        <TableHeader>
          <TableRow>
            <TableHead className="w-16">Order</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead className="w-24 text-end">Total</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map(({ id, customer, total }) => (
            <TableRow key={id}>
              <TableCell>{id}</TableCell>
              <TableCell>
                <Truncate>{customer}</Truncate>
              </TableCell>
              <TableCell className="text-end tabular-nums">{total}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
