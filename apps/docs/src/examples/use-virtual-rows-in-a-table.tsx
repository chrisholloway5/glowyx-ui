"use client";

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useVirtualRows,
} from "glowyx-ui";
import { useRef } from "react";

const places = ["Harbour", "Old mill", "North pier", "Lighthouse"];

const readings = Array.from({ length: 5000 }, (_, index) => ({
  id: index + 1,
  place: places[index % places.length],
  level: (((index * 13) % 57) / 10 + 1).toFixed(1),
}));

/** Holds the place of the rows that aren't drawn. */
function Space({ height }: { height: number }) {
  return height > 0 ? (
    // biome-ignore lint/a11y/noAriaHiddenOnFocusable: a table row takes no focus
    <tr aria-hidden="true">
      <td colSpan={3} style={{ height, padding: 0 }} />
    </tr>
  ) : null;
}

export default function UseVirtualRowsInATable() {
  const box = useRef<HTMLElement>(null);
  const { items, before, after } = useVirtualRows({
    count: readings.length,
    getKey: (index) => readings[index]?.id ?? index,
    estimate: 41,
    scroller: box,
  });
  return (
    <section
      ref={box}
      aria-label="Water levels"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the keyboard needs a way to scroll the box
      tabIndex={0}
      className="h-80 w-full max-w-md overflow-y-auto rounded-lg border border-border focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      {/* The header is the first row of the table, so the rows below count from two. */}
      <Table aria-rowcount={readings.length + 1} className="table-fixed">
        <TableCaption className="pt-3">Water levels this month</TableCaption>
        <TableHeader>
          <TableRow aria-rowindex={1}>
            <TableHead>Reading</TableHead>
            <TableHead>Place</TableHead>
            <TableHead className="text-end">Level</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <Space height={before} />
          {items.map(({ index, key, measure }) => (
            <TableRow key={key} ref={measure} aria-rowindex={index + 2}>
              <TableCell className="tabular-nums">{readings[index]?.id}</TableCell>
              <TableCell>{readings[index]?.place}</TableCell>
              <TableCell className="text-end tabular-nums">{readings[index]?.level} m</TableCell>
            </TableRow>
          ))}
          <Space height={after} />
        </TableBody>
      </Table>
    </section>
  );
}
