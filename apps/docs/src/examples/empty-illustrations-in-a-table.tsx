"use client";

import {
  Badge,
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  NoResultsIllustration,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Toggle,
  ToggleGroup,
} from "glowyx-ui";
import { useRef, useState } from "react";

const invoices = [
  { id: "1042", customer: "Harbour Studio", status: "Paid", amount: "$1,280.00" },
  { id: "1043", customer: "Fern & Oak", status: "Open", amount: "$460.00" },
  { id: "1044", customer: "Okafor Books", status: "Paid", amount: "$92.50" },
];

export default function EmptyIllustrationsInATable() {
  const [status, setStatus] = useState("Overdue");
  const filters = useRef<HTMLDivElement>(null);
  const found = invoices.filter((invoice) => status === "All" || invoice.status === status);

  function clear() {
    setStatus("All");
    // The button goes away with the picture, and the focus would go with it.
    filters.current?.querySelector("button")?.focus();
  }

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <ToggleGroup
        ref={filters}
        aria-label="Status"
        size="sm"
        value={[status]}
        onValueChange={([next]) => next && setStatus(next)}
      >
        {["All", "Open", "Paid", "Overdue"].map((name) => (
          <Toggle key={name} value={name}>
            {name}
          </Toggle>
        ))}
      </ToggleGroup>
      <Table aria-label="Invoices">
        <TableHeader>
          <TableRow>
            <TableHead>Invoice</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-end">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {found.map(({ id, customer, status, amount }) => (
            <TableRow key={id}>
              <TableCell>{id}</TableCell>
              <TableCell>{customer}</TableCell>
              <TableCell>
                <Badge variant="outline">{status}</Badge>
              </TableCell>
              <TableCell className="text-end tabular-nums">{amount}</TableCell>
            </TableRow>
          ))}
          {found.length === 0 && (
            <TableRow>
              <TableCell colSpan={4}>
                <EmptyState live>
                  <EmptyStateMedia variant="bare">
                    <NoResultsIllustration size="sm" />
                  </EmptyStateMedia>
                  <EmptyStateTitle>No {status.toLowerCase()} invoices</EmptyStateTitle>
                  <EmptyStateDescription>
                    There are {invoices.length} with another status.
                  </EmptyStateDescription>
                  <EmptyStateActions>
                    <Button variant="outline" size="sm" onClick={clear}>
                      Show all
                    </Button>
                  </EmptyStateActions>
                </EmptyState>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
