"use client";

import {
  Button,
  LoadingOverlay,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { useEffect, useState } from "react";

const invoices = Array.from({ length: 40 }, (_, i) => ({
  number: `2026-${String(140 - i).padStart(4, "0")}`,
  total: `€${(((i * 137) % 900) + 80).toFixed(2)}`,
}));

export default function LoadingOverlayTable() {
  const [newestFirst, setNewestFirst] = useState(true);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => {
      setNewestFirst((now) => !now);
      setLoading(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, [loading]);
  const rows = newestFirst ? invoices : [...invoices].reverse();
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-3">
      <Button size="sm" variant="outline" disabled={loading} onClick={() => setLoading(true)}>
        {newestFirst ? "Oldest first" : "Newest first"}
      </Button>
      <section
        aria-label="Invoices"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
        tabIndex={0}
        className="h-72 w-full overflow-y-auto rounded-lg border border-border focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <LoadingOverlay loading={loading} label="Sorting" showLabel>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead className="text-end">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ number, total }) => (
                <TableRow key={number}>
                  <TableCell>{number}</TableCell>
                  <TableCell className="text-end tabular-nums">{total}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </LoadingOverlay>
      </section>
    </div>
  );
}
