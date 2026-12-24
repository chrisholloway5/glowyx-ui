"use client";

import {
  FieldTrigger,
  FieldTriggerValue,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { Building2Icon } from "lucide-react";
import { useState } from "react";

const customers = [
  { name: "Harbour Bakery", city: "Bristol", orders: 48 },
  { name: "North Road Cycles", city: "Leeds", orders: 31 },
  { name: "Willow Dental", city: "York", orders: 12 },
];

export default function FieldTriggerTable() {
  const [open, setOpen] = useState(false);
  const [customer, setCustomer] = useState<string | null>(null);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <FieldTrigger
            aria-label="Customer"
            className="max-w-sm"
            icon={<Building2Icon />}
            placeholder="Choose a customer"
            showClear
            onClear={() => setCustomer(null)}
          >
            <FieldTriggerValue>{customer}</FieldTriggerValue>
          </FieldTrigger>
        }
      />
      <PopoverContent align="start" sideOffset={6} className="w-auto min-w-(--anchor-width)">
        <PopoverTitle>Customers</PopoverTitle>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>City</TableHead>
              <TableHead className="text-end">Orders</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers.map(({ name, city, orders }) => (
              <TableRow key={name}>
                <TableCell>
                  <button
                    type="button"
                    className="cursor-pointer rounded-sm font-medium underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
                    onClick={() => {
                      setCustomer(name);
                      setOpen(false);
                    }}
                  >
                    {name}
                  </button>
                </TableCell>
                <TableCell>{city}</TableCell>
                <TableCell className="text-end tabular-nums">{orders}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </PopoverContent>
    </Popover>
  );
}
