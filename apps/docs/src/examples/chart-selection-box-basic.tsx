"use client";

import {
  ChartFrame,
  ChartPlot,
  type ChartPoint,
  ChartPoints,
  ChartSelectionBox,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useChartFrame,
} from "glowyx-ui";
import { useState } from "react";

const streets = ["Mill Lane", "Harbour Road", "Station Street", "Church Hill", "Elm Avenue"];
const flats = Array.from({ length: 45 }, (_, i) => {
  const size = 28 + ((i * 37) % 79);
  return {
    address: `${streets[i % streets.length]} ${4 + ((i * 13) % 60)}`,
    size,
    rent: Math.round((420 + size * 9.5 + ((i * 53) % 17) * 26) / 10) * 10,
  };
});
const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

function Flats() {
  const { visible, values, point } = useChartFrame();
  const points = visible.map((row): ChartPoint => {
    const { x, y } = point(row, values[0]?.[row] ?? 0);
    return { id: String(row), x, y, series: 0 };
  });
  return <ChartPoints points={points} fill="soft" />;
}

export default function ChartSelectionBoxBasic() {
  const [rows, setRows] = useState<number[]>([]);
  const shown = rows.length > 0 ? rows.flatMap((row) => flats[row] ?? []) : flats;
  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <ChartFrame
        data={flats}
        index="size"
        indexScale="number"
        rowText={(row) => `${flats[row]?.address}, ${flats[row]?.size} m²`}
        series={[{ key: "rent", label: "Rent" }]}
        swatch="dot"
        pointer="mark"
        baseline="data"
        format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
        indexAxis={{ title: "Size in m²" }}
        label="Flats to let by size and rent"
        locale="en-US"
      >
        <ChartPlot>
          <Flats />
        </ChartPlot>
        <ChartSelectionBox
          defaultBoxed={{ from: 46, to: 70, low: 980, high: 1190 }}
          onBoxedChange={(_, inside) => setRows(inside)}
        />
      </ChartFrame>
      <Table size="sm">
        <TableCaption>
          {rows.length > 0 ? "Flats in the box" : "All flats"}: {shown.length}
          {shown.length > 5 ? ", the first 5 here" : null}
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Address</TableHead>
            <TableHead numeric>Size, m²</TableHead>
            <TableHead numeric>Rent</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {shown.slice(0, 5).map(({ address, size, rent }) => (
            <TableRow key={address}>
              <TableCell>{address}</TableCell>
              <TableCell numeric>{size}</TableCell>
              <TableCell numeric suppressHydrationWarning>
                {money.format(rent)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
