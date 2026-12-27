"use client";

import { SeriesPicker } from "glowyx-ui";
import { useState } from "react";

const series = [
  { id: "cpu", label: "Processor", group: "Machine", detail: "share" },
  { id: "mem", label: "Memory", group: "Machine", detail: "gigabytes" },
  { id: "disk", label: "Disk", group: "Machine", detail: "gigabytes" },
  { id: "req", label: "Requests", group: "Service", detail: "per second" },
  { id: "err", label: "Errors", group: "Service", detail: "per second" },
  { id: "wait", label: "Waiting time", group: "Service", detail: "milliseconds" },
];

export default function SeriesPickerGroups() {
  const [rest, setRest] = useState<"pale" | "hidden">("pale");

  return (
    <SeriesPicker
      series={series}
      variant="panel"
      defaultValue={["req", "err"]}
      rest={rest}
      onRestChange={setRest}
    />
  );
}
