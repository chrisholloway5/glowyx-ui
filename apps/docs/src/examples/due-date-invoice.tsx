"use client";

import {
  addDays,
  DueDate,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToday,
} from "glowyx-ui";

const zone = "Europe/London";
const invoices = [
  { id: "INV-0412", amount: "£1,240.00", days: -37 },
  { id: "INV-0431", amount: "£86.50", days: -1 },
  { id: "INV-0438", amount: "£410.00", days: 2 },
  { id: "INV-0440", amount: "£2,015.20", days: 21 },
];

export default function DueDateInvoice() {
  // The day of the company, wherever the reader is.
  const today = useToday({ timeZone: zone });
  return (
    <Table aria-label="Invoices">
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead>Payment</TableHead>
          <TableHead className="text-end">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map(({ id, amount, days }) => (
          <TableRow key={id}>
            <TableCell className="font-medium">{id}</TableCell>
            <TableCell>
              <DueDate
                variant="badge"
                format="both"
                className="whitespace-nowrap"
                value={today && addDays(today, days)}
                timeZone={zone}
                locale="en-GB"
              />
            </TableCell>
            <TableCell className="text-end tabular-nums">{amount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
