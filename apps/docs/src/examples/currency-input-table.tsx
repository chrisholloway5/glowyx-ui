"use client";

import {
  CurrencyInput,
  sumMoney,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  useMoney,
} from "glowyx-ui";
import { useState } from "react";

const planned = [
  { id: "rent", name: "Rent", amount: "1450.00" },
  { id: "travel", name: "Travel", amount: "320.50" },
  { id: "refund", name: "Tax refund", amount: "-210.00" },
];

export default function CurrencyInputTable() {
  const [rows, setRows] = useState<{ id: string; name: string; amount: string | null }[]>(planned);
  const money = useMoney({ currency: "EUR", locale: "en-IE" });
  const total = sumMoney(
    rows.map(({ amount }) => amount ?? "0"),
    "EUR",
  );
  const change = (id: string, amount: string | null) =>
    setRows((all) => all.map((row) => (row.id === id ? { ...row, amount } : row)));
  return (
    <Table className="max-w-md">
      <TableCaption>Budget for March</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Item</TableHead>
          <TableHead numeric>Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(({ id, name, amount }) => (
          <TableRow key={id}>
            <TableHead scope="row" className="font-normal text-foreground">
              {name}
            </TableHead>
            <TableCell numeric>
              <CurrencyInput
                aria-label={`Amount for ${name}`}
                allowNegative
                align="end"
                currency="EUR"
                locale="en-IE"
                size="sm"
                value={amount}
                onValueChange={(next) => change(id, next)}
                className="ms-auto w-36"
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell>Total</TableCell>
          <TableCell numeric suppressHydrationWarning>
            {money.format(total)}
          </TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}
