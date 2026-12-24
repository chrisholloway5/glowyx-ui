"use client";

import {
  Checkbox,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { useState } from "react";

const orders = [
  { id: "#1042", customer: "Ana Silva", amount: "$120.00" },
  { id: "#1041", customer: "Ben Okafor", amount: "$64.50" },
  { id: "#1040", customer: "Chloé Martin", amount: "$210.00" },
  { id: "#1039", customer: "Dev Patel", amount: "$35.00" },
];

export default function TableSelectable() {
  const [selected, setSelected] = useState(["#1041"]);
  const select = (id: string, checked: boolean) =>
    setSelected((ids) => (checked ? [...ids, id] : ids.filter((other) => other !== id)));

  return (
    <Table>
      <TableCaption>Orders to export</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">
            <Checkbox
              aria-label="Select all orders"
              checked={selected.length === orders.length}
              indeterminate={selected.length > 0 && selected.length < orders.length}
              onCheckedChange={(checked) =>
                setSelected(checked ? orders.map((order) => order.id) : [])
              }
            />
          </TableHead>
          <TableHead>Order</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead className="text-end">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((order) => (
          <TableRow key={order.id} data-selected={selected.includes(order.id)}>
            <TableCell>
              <Checkbox
                aria-label={`Select order ${order.id}`}
                checked={selected.includes(order.id)}
                onCheckedChange={(checked) => select(order.id, checked)}
              />
            </TableCell>
            <TableHead scope="row" className="font-normal text-foreground">
              {order.id}
            </TableHead>
            <TableCell>{order.customer}</TableCell>
            <TableCell className="text-end">{order.amount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
