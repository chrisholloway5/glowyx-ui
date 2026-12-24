"use client";

import { Button, LineChart, useChartExport } from "glowyx-ui";
import { useRef, useState } from "react";

const readings = [
  { hour: "6:00", celsius: 4.1 },
  { hour: "9:00", celsius: 6.8 },
  { hour: "12:00", celsius: 11.2 },
  { hour: "15:00", celsius: 12.6 },
  { hour: "18:00", celsius: 8.9 },
  { hour: "21:00", celsius: 5.7 },
];

export default function ChartExportOwnButton() {
  const chart = useRef<HTMLElement>(null);
  const { toBlob, pending } = useChartExport(chart, { background: "transparent" });
  const [pictures, setPictures] = useState<string[]>([]);

  async function addToReport() {
    const picture = await toBlob("png");
    // This is where you would send it to your server.
    setPictures((all) => [
      ...all,
      `Picture ${all.length + 1}, ${Math.ceil(picture.size / 1024)} KB`,
    ]);
  }

  return (
    <div className="flex w-full max-w-xl flex-col items-start gap-4">
      <LineChart
        ref={chart}
        data={readings}
        index="hour"
        series={[{ key: "celsius", label: "Greenhouse" }]}
        label="Temperature in the greenhouse"
        className="w-full"
        format={{ style: "unit", unit: "celsius" }}
        locale="en-US"
      />
      <Button size="sm" loading={pending} onClick={addToReport}>
        Add to the report
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {pictures.length > 0 ? `In the report: ${pictures.join("; ")}` : "The report is empty."}
      </p>
    </div>
  );
}
