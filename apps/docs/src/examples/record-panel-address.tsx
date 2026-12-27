"use client";

import {
  type DataColumn,
  DataTable,
  RecordPanel,
  RecordPanelBody,
  useDataTable,
  useRecordPanel,
} from "glowyx-ui";

interface Bridge {
  id: string;
  name: string;
  river: string;
  metres: number;
  text: string;
}

const bridges: Bridge[] = [
  {
    id: "old-toll",
    name: "Old Toll Bridge",
    river: "Wümme",
    metres: 48,
    text: "Stone, from 1782. Closed to lorries since the flood. The next look at its piers is in May.",
  },
  {
    id: "railway",
    name: "Railway Bridge",
    river: "Weser",
    metres: 211,
    text: "Steel, painted every twelve years. The footpath on its south side is lit at night.",
  },
  {
    id: "mill",
    name: "Mill Footbridge",
    river: "Ochtum",
    metres: 19,
    text: "Oak on two beams. Four boards were changed last autumn, and the handrail this spring.",
  },
];

const columns: DataColumn<Bridge>[] = [
  { id: "name", header: "Bridge", rowHeader: true },
  { id: "river", header: "River" },
  { id: "metres", header: "Length", align: "end", cell: ({ metres }) => `${metres} m` },
];

/** With a page for each record it would be `/bridges/${id}`, and `/bridges` for the list. */
const href = (id: string | null) => (id === null ? "?" : `?bridge=${id}`);

export default function RecordPanelAddress() {
  const table = useDataTable({ rows: bridges, columns, getRowId: ({ id }) => id });
  // In an app `defaultValue` is the record that the address names, from your router.
  const panel = useRecordPanel({ table, href });

  return (
    <div className="flex w-full max-w-4xl">
      <DataTable table={table} label="Bridges" features={[panel.feature]} className="pe-1" />
      <RecordPanel panel={panel} size="sm" besideFrom={40} title={({ name }) => name}>
        {({ text, river, metres }) => (
          <RecordPanelBody className="flex flex-col gap-3 text-sm">
            <p>{text}</p>
            <p className="text-muted-foreground">
              {metres} m over the {river}
            </p>
          </RecordPanelBody>
        )}
      </RecordPanel>
    </div>
  );
}
