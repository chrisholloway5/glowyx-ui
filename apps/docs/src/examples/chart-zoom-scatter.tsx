"use client";

import { ChartFrame, ChartPlot, ChartPoints, ChartZoom, useChartFrame } from "glowyx-ui";

const flats = Array.from({ length: 140 }, (_, i) => {
  const size = 24 + ((i * 47) % 131) + ((i * 7) % 10) / 10;
  return { size, rent: Math.round(310 + size * 9.4 + ((i * 53) % 37) * 11) };
});

function Flats() {
  const { visible, values, point } = useChartFrame();
  return (
    <ChartPoints
      fill="soft"
      points={visible.flatMap((row) => {
        const rent = values[0]?.[row] ?? null;
        return rent === null ? [] : [{ id: String(row), series: 0, ...point(row, rent) }];
      })}
    />
  );
}

export default function ChartZoomScatter() {
  return (
    <ChartFrame
      data={flats}
      index="size"
      indexScale="number"
      indexFormat={{ maximumFractionDigits: 1 }}
      indexAxis={{ title: "Size in square metres" }}
      series={[{ key: "rent", label: "Rent" }]}
      swatch="point"
      baseline="data"
      pointer="mark"
      format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      label="Rent and size of 140 flats"
      showLabel
      locale="en-US"
      className="h-80 w-full max-w-xl"
    >
      <ChartPlot>
        <Flats />
      </ChartPlot>
      <ChartZoom />
    </ChartFrame>
  );
}
