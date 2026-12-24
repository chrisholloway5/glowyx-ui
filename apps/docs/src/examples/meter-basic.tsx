"use client";

import { Meter, MeterLabel, MeterValue } from "glowyx-ui";

export default function MeterBasic() {
  return (
    <Meter value={36} max={50} className="max-w-sm">
      <MeterLabel>Storage</MeterLabel>
      <MeterValue>{(_, value) => `${value} of 50 GB`}</MeterValue>
    </Meter>
  );
}
