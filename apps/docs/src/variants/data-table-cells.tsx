"use client";

import {
  ActionsCell,
  BarCell,
  BooleanCell,
  CopyCell,
  DateCell,
  EmptyCell,
  LinkCell,
  MenuItem,
  NumberCell,
  PersonCell,
  ProgressCell,
  StatusCell,
  Table,
  TableBody,
  TableCell,
  TableRow,
  TagsCell,
  TextCell,
  TrendCell,
} from "glowyx-ui";
import type { ReactElement } from "react";
import type { CombinationOf } from "../content/item.ts";
import type cells from "../content/items/data-table-cells.ts";

type Look = CombinationOf<typeof cells>;

const drawn: Record<Look["kind"], (muted: boolean) => ReactElement> = {
  text: (muted) => <TextCell muted={muted}>Two tables by the window</TextCell>,
  number: (muted) => <NumberCell value={12480} muted={muted} locale="en-IE" />,
  money: (muted) => (
    <NumberCell
      value={-86.5}
      format={{ style: "currency", currency: "EUR" }}
      muted={muted}
      locale="en-IE"
    />
  ),
  date: (muted) => <DateCell value="2026-03-29" muted={muted} locale="en-IE" />,
  person: (muted) => <PersonCell name="Ines Moreau" detail="Keeper" muted={muted} />,
  status: () => <StatusCell tone="success">Paid</StatusCell>,
  tags: () => <TagsCell tags={["Frost", "Wind", "Repairs", "Search", "Audio"]} />,
  link: (muted) => <LinkCell href="https://example.com/guide" muted={muted} />,
  copy: (muted) => <CopyCell value="ord_7Qm2XbT9aLkR4c" short muted={muted} />,
  boolean: (muted) => <BooleanCell value muted={muted} />,
  progress: () => <ProgressCell value={0.62} locale="en-IE" />,
  trend: (muted) => <TrendCell values={[18, 22, 21, 27, 30, 29, 34]} muted={muted} />,
  bar: (muted) => <BarCell value={312} max={401} muted={muted} locale="en-IE" />,
  actions: () => (
    <ActionsCell label="order 1042">
      <MenuItem>Open</MenuItem>
    </ActionsCell>
  ),
  empty: () => <EmptyCell />,
};

export default function DataTableCellsVariant({ kind, size, muted }: Look) {
  return (
    <Table aria-label={`${kind}, ${size}, muted ${muted}`} size={size} className="w-60">
      <TableBody>
        <TableRow>
          <TableCell>{drawn[kind](muted === "on")}</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}
