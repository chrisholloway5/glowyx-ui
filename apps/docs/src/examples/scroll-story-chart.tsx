"use client";

import {
  LineChart,
  ScrollBox,
  ScrollStory,
  ScrollStoryStage,
  ScrollStoryStep,
  ScrollStorySteps,
} from "glowyx-ui";

const years = [
  { year: "2020", bikes: 210, buses: 640, cars: 910 },
  { year: "2021", bikes: 260, buses: 560, cars: 880 },
  { year: "2022", bikes: 390, buses: 610, cars: 790 },
  { year: "2023", bikes: 520, buses: 690, cars: 660 },
  { year: "2024", bikes: 640, buses: 720, cars: 580 },
  { year: "2025", bikes: 730, buses: 750, cars: 490 },
];
const lines = [
  { key: "cars", label: "Cars" },
  { key: "bikes", label: "Bikes" },
  { key: "buses", label: "Buses" },
] as const;

export default function ScrollStoryChart() {
  return (
    <ScrollBox
      axis="y"
      label="Six years on the harbour bridge"
      className="h-[28rem] w-full rounded-lg border border-border [--glowyx-sticky-top:0px]"
    >
      <ScrollStory
        side="start"
        narrow="sticky"
        className="px-6 py-10 [--glowyx-scroll-story-gap:15rem]"
      >
        <ScrollStoryStage className="p-4">
          {(_, index) => (
            <LineChart
              data={years}
              index="year"
              series={lines.slice(0, index + 1)}
              label="Crossings a day on the harbour bridge"
              locale="en-GB"
              className="w-full"
            />
          )}
        </ScrollStoryStage>
        <ScrollStorySteps>
          <ScrollStoryStep value="cars">
            <h3 className="font-semibold text-xl tracking-tight">Half as many cars</h3>
            <p className="mt-2">In 2020 there were 910 a day on the bridge. Now there are 490.</p>
          </ScrollStoryStep>
          <ScrollStoryStep value="bikes">
            <h3 className="font-semibold text-xl tracking-tight">The new lane</h3>
            <p className="mt-2">It opened in 2022, and bikes have more than tripled since 2020.</p>
          </ScrollStoryStep>
          <ScrollStoryStep value="buses">
            <h3 className="font-semibold text-xl tracking-tight">Buses are on time again</h3>
            <p className="mt-2">
              With fewer cars before them they run every six minutes: 750 a day.
            </p>
          </ScrollStoryStep>
        </ScrollStorySteps>
      </ScrollStory>
    </ScrollBox>
  );
}
