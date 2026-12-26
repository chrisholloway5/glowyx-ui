"use client";

import {
  LiveValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useInterval,
} from "glowyx-ui";
import { useState } from "react";

const metals = [
  { name: "Copper", unit: "per kg", price: 8.94 },
  { name: "Silver", unit: "per ounce", price: 29.35 },
  { name: "Gold", unit: "per ounce", price: 2418.6 },
];
const price = (start: number, turn: number, place: number) =>
  start * (1 + Math.sin(turn * 1.7 + place * 2) / 400);

export default function LiveValuePrices() {
  const [turn, setTurn] = useState(0);

  // Stands for a socket that sends one price after the other.
  useInterval(() => setTurn(turn + 1), 1500, { whenHidden: "pause" });

  return (
    <Table className="max-w-md">
      <TableHeader>
        <TableRow>
          <TableHead>Metal</TableHead>
          <TableHead className="text-end">Price</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {metals.map(({ name, unit, price: start }, i) => (
          <TableRow key={name}>
            <TableCell>
              {name} <span className="text-muted-foreground">{unit}</span>
            </TableCell>
            <TableCell className="text-end">
              <LiveValue
                size="sm"
                align="end"
                value={price(start, Math.floor((turn + i) / 3), i)}
                format={{ style: "currency", currency: "EUR" }}
                locale="en-IE"
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
