"use client";

import {
  Pager,
  PagerRange,
  PagerSize,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { useState } from "react";

const streets = ["Harbour Road", "Mill Lane", "Station Street", "Church Hill", "Orchard Way"];
const orders = Array.from({ length: 47 }, (_, index) => ({
  number: 5306 - index,
  street: `${streets[index % streets.length]} ${(index * 7) % 60 || 1}`,
  parcels: 1 + ((index * 5) % 4),
}));

export default function PagerTableFooter() {
  const [page, setPage] = useState(2);
  const [pageSize, setPageSize] = useState(5);
  return (
    <div className="flex w-full flex-col gap-4">
      <Table aria-label="Orders">
        <TableHeader>
          <TableRow>
            <TableHead>Order</TableHead>
            <TableHead>Address</TableHead>
            <TableHead className="text-end">Parcels</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.slice((page - 1) * pageSize, page * pageSize).map((order) => (
            <TableRow key={order.number}>
              <TableCell className="tabular-nums">{order.number}</TableCell>
              <TableCell>{order.street}</TableCell>
              <TableCell className="text-end tabular-nums">{order.parcels}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Pager
        label="Pages of orders"
        size="sm"
        total={orders.length}
        page={page}
        onPageChange={setPage}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
      >
        <PagerRange />
        <PagerSize options={[5, 10, 20]} />
      </Pager>
    </div>
  );
}
