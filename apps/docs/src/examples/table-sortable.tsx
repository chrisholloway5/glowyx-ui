"use client";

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
  TableSortButton,
} from "glowyx-ui";
import { useState } from "react";

const orders = [
  { id: "#1042", customer: "Ana Silva", status: "Paid", variant: "success", amount: 120 },
  { id: "#1041", customer: "Ben Okafor", status: "Pending", variant: "warning", amount: 64.5 },
  { id: "#1040", customer: "Chloé Martin", status: "Paid", variant: "success", amount: 210 },
  { id: "#1039", customer: "Dev Patel", status: "Overdue", variant: "error", amount: 35 },
] as const;

type Column = "customer" | "amount";
type Sort = { column: Column; direction: "ascending" | "descending" } | null;

const money = (amount: number) => `$${amount.toFixed(2)}`;

function sortOrders(sort: Sort) {
  if (!sort) return [...orders];
  const sign = sort.direction === "ascending" ? 1 : -1;
  return [...orders].sort((a, b) =>
    sort.column === "amount"
      ? sign * (a.amount - b.amount)
      : sign * a.customer.localeCompare(b.customer),
  );
}

export default function TableSortable() {
  const [sort, setSort] = useState<Sort>(null);
  // A press on the sorted column flips its direction; a press on another sorts it ascending.
  const press = (column: Column) =>
    setSort({
      column,
      direction:
        sort?.column === column && sort.direction === "ascending" ? "descending" : "ascending",
    });
  const sortOf = (column: Column) => (sort?.column === column ? sort.direction : undefined);

  return (
    <Table>
      <TableCaption>Recent orders</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Order</TableHead>
          <TableHead sort={sortOf("customer")}>
            <TableSortButton onClick={() => press("customer")}>Customer</TableSortButton>
          </TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-end" sort={sortOf("amount")}>
            <TableSortButton onClick={() => press("amount")}>Amount</TableSortButton>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sortOrders(sort).map((order) => (
          <TableRow key={order.id}>
            <TableHead scope="row" className="font-normal text-foreground">
              {order.id}
            </TableHead>
            <TableCell>{order.customer}</TableCell>
            <TableCell>
              <Badge variant={order.variant}>{order.status}</Badge>
            </TableCell>
            <TableCell className="text-end">{money(order.amount)}</TableCell>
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
