import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

const invoices = [
  { id: "2041", customer: "Harbour Café", state: "12 days late", tone: "error", amount: "€480.00" },
  {
    id: "2042",
    customer: "North School",
    state: "Due today",
    tone: "warning",
    amount: "€1,250.00",
  },
  { id: "2043", customer: "Garden Centre", state: "Paid", tone: "success", amount: "€96.50" },
  { id: "2044", customer: "Old Station", state: "Sent", tone: "default", amount: "€310.00" },
] as const;

export default function TableRowTones() {
  return (
    <Table size="lg">
      <TableCaption>Invoices</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>State</TableHead>
          <TableHead numeric>Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map(({ id, customer, state, tone, amount }) => (
          <TableRow key={id} tone={tone}>
            <TableHead scope="row" className="text-foreground">
              {id}
            </TableHead>
            <TableCell>{customer}</TableCell>
            {/* The tone says nothing to a screen reader. This does. */}
            <TableCell>{state}</TableCell>
            <TableCell numeric>{amount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
