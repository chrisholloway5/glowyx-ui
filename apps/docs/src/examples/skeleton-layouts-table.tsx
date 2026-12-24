"use client";

import {
  Button,
  SkeletonRows,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { useState } from "react";

const orders = [
  { id: "1042", customer: "Ada Lovelace", total: "£128.00" },
  { id: "1041", customer: "Grace Hopper", total: "£64.50" },
  { id: "1040", customer: "Alan Turing", total: "£310.20" },
];

export default function SkeletonLayoutsTable() {
  const [loading, setLoading] = useState(true);
  return (
    <div className="w-full max-w-lg space-y-4">
      <Table aria-label="Latest orders" aria-busy={loading}>
        <TableHeader>
          <TableRow>
            <TableHead>Order</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Total</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <SkeletonRows inTable rows={3} columns={3} />
          ) : (
            orders.map(({ id, customer, total }) => (
              <TableRow key={id}>
                <TableCell>{id}</TableCell>
                <TableCell>{customer}</TableCell>
                <TableCell>{total}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      <Button size="sm" variant="outline" onClick={() => setLoading(!loading)}>
        {loading ? "Show the orders" : "Load again"}
      </Button>
    </div>
  );
}
