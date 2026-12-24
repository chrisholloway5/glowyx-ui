"use client";

import {
  RelativeTime,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useNow,
} from "glowyx-ui";

const HOUR = 3_600_000;

const devices = [
  { name: "Greenhouse", reading: "21.4 °C", hours: 0.05 },
  { name: "Seed room", reading: "23.0 °C", hours: 0.4 },
  { name: "Cold store", reading: "3.8 °C", hours: 5 },
  { name: "Rain gauge", reading: "12 mm", hours: 75 },
];

export default function RelativeTimeTable() {
  const opened = useNow({ paused: true });
  return (
    <Table aria-label="Sensors" className="max-w-md">
      <TableHeader>
        <TableRow>
          <TableHead>Sensor</TableHead>
          <TableHead className="text-end">Reading</TableHead>
          <TableHead className="text-end">Seen</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {devices.map(({ name, reading, hours }) => (
          <TableRow key={name}>
            <TableHead scope="row" className="font-normal text-foreground">
              {name}
            </TableHead>
            <TableCell className="text-end tabular-nums">{reading}</TableCell>
            <TableCell className="text-end">
              <RelativeTime
                value={opened === null ? null : opened - hours * HOUR}
                format="elapsed"
                tone="muted"
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
