"use client";

import {
  Button,
  ErrorBoundary,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { useState } from "react";

const money = (amount: number, currency: string) =>
  // An unknown currency makes this throw.
  new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(amount);

function Price({ amount, currency }: { amount: number; currency: string }) {
  return money(amount, currency);
}

export default function ErrorBoundaryInline() {
  const [currency, setCurrency] = useState("GBP");
  const orders = [
    { id: "1042", amount: 39, currency: "GBP" },
    { id: "1043", amount: 120.5, currency },
    { id: "1044", amount: 18, currency: "EUR" },
  ];

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Order</TableHead>
            <TableHead className="text-end">Price</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order) => (
            <TableRow key={order.id}>
              <TableCell>{order.id}</TableCell>
              <TableCell className="text-end tabular-nums" suppressHydrationWarning>
                <ErrorBoundary scope="inline" onReset={() => setCurrency("GBP")}>
                  <Price amount={order.amount} currency={order.currency} />
                </ErrorBoundary>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Button className="self-center" variant="outline" onClick={() => setCurrency("?")}>
        Break one cell
      </Button>
    </div>
  );
}
