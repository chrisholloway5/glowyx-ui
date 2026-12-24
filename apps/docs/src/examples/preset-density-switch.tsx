"use client";

import {
  Button,
  Checkbox,
  Input,
  SegmentedControl,
  SegmentedControlItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  ThemeScope,
  type ThemeScopeProps,
} from "glowyx-ui";
import { useState } from "react";

const orders = [
  { id: "1042", customer: "Ana Silva", amount: "$120.00" },
  { id: "1041", customer: "Ben Okafor", amount: "$64.50" },
  { id: "1040", customer: "Chloé Martin", amount: "$210.00" },
];
const states = [
  { value: "open", label: "Open" },
  { value: "paid", label: "Paid" },
];

export default function PresetDensitySwitch() {
  const [density, setDensity] = useState<NonNullable<ThemeScopeProps["density"]>>("compact");

  return (
    <div className="flex w-full flex-col gap-5">
      <SegmentedControl
        aria-label="Density"
        value={density}
        onValueChange={setDensity}
        className="self-start"
      >
        <SegmentedControlItem value="compact">Compact</SegmentedControlItem>
        <SegmentedControlItem value="cozy">Cozy</SegmentedControlItem>
        <SegmentedControlItem value="normal">Normal</SegmentedControlItem>
        <SegmentedControlItem value="touch">Touch</SegmentedControlItem>
      </SegmentedControl>

      <ThemeScope density={density} className="flex flex-col gap-(--glowyx-gap-stack,0.75rem)">
        <div className="flex flex-wrap gap-2">
          <Input aria-label="Search orders" placeholder="Search orders" className="w-44" />
          <Select items={states} defaultValue="open">
            <SelectTrigger aria-label="State" className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {states.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button>New order</Button>
        </div>
        <Table aria-label="Orders">
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead numeric>Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map(({ id, customer, amount }) => (
              <TableRow key={id}>
                <TableCell>
                  <Checkbox aria-label={`Order ${id}`} /> <span className="ms-2">{id}</span>
                </TableCell>
                <TableCell>{customer}</TableCell>
                <TableCell numeric>{amount}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ThemeScope>
    </div>
  );
}
