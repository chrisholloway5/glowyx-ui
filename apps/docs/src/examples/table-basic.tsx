import {
  Badge,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

const orders = [
  { id: "#1042", customer: "Ana Silva", status: "Paid", variant: "success", amount: "$120.00" },
  { id: "#1041", customer: "Ben Okafor", status: "Pending", variant: "warning", amount: "$64.50" },
  { id: "#1040", customer: "Chloé Martin", status: "Paid", variant: "success", amount: "$210.00" },
  { id: "#1039", customer: "Dev Patel", status: "Overdue", variant: "error", amount: "$35.00" },
] as const;

export default function TableBasic() {
  return (
    <Table>
      <TableCaption>Recent orders</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Order</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-end">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((order) => (
          <TableRow key={order.id}>
            <TableHead scope="row" className="font-normal text-foreground">
              {order.id}
            </TableHead>
            <TableCell>{order.customer}</TableCell>
            <TableCell>
              <Badge variant={order.variant}>{order.status}</Badge>
            </TableCell>
            <TableCell className="text-end">{order.amount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={3}>Total</TableCell>
          <TableCell className="text-end">$429.50</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}
