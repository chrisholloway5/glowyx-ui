"use client";

import {
  DateFilter,
  type DateFilterValue,
  matchesDateFilter,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToday,
} from "glowyx-ui";
import { useState } from "react";

const orders = [
  { id: "#1042", customer: "Ana Silva", created: "2027-03-22T09:14:00Z", shipped: null },
  { id: "#1041", customer: "Ben Okafor", created: "2027-03-18T16:40:00Z", shipped: "2027-03-20" },
  { id: "#1040", customer: "Chloé Martin", created: "2027-02-26T11:05:00Z", shipped: "2027-03-01" },
  { id: "#1039", customer: "Dev Patel", created: "2027-02-09T08:30:00Z", shipped: "2027-02-10" },
];

const timeZone = "Europe/London";
const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone });

export default function DateFilterTable() {
  const today = useToday({ timeZone }) ?? "2027-03-22";
  const [created, setCreated] = useState<DateFilterValue | null>({
    operator: "before",
    date: "2027-03-22",
  });
  const [shipped, setShipped] = useState<DateFilterValue | null>(null);
  const shown = orders.filter(
    (order) =>
      matchesDateFilter(created, order.created, { today, timeZone }) &&
      matchesDateFilter(shipped, order.shipped, { today, timeZone }),
  );
  const shared = { size: "sm", locale: "en-GB", timeZone } as const;
  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <DateFilter {...shared} label="Created" value={created} onValueChange={setCreated} />
        <DateFilter {...shared} label="Shipped" value={shipped} onValueChange={setShipped} />
      </div>
      <Table>
        <TableCaption>
          {shown.length === 1 ? "1 order" : `${shown.length} orders`} of {orders.length}
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Order</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Created</TableHead>
            <TableHead>Shipped</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {shown.map((order) => (
            <TableRow key={order.id}>
              <TableHead scope="row" className="font-normal text-foreground">
                {order.id}
              </TableHead>
              <TableCell>{order.customer}</TableCell>
              <TableCell suppressHydrationWarning>{day.format(new Date(order.created))}</TableCell>
              <TableCell suppressHydrationWarning>
                {order.shipped ? day.format(new Date(order.shipped)) : "Not yet"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
