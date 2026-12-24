"use client";

import { BarRaceChart, Button } from "glowyx-ui";
import { useState } from "react";

const years = [2019, 2020, 2021, 2022, 2023, 2024];
const trips = {
  Bus: [412, 236, 281, 340, 372, 391],
  Metro: [388, 171, 229, 325, 381, 418],
  Tram: [145, 88, 104, 131, 152, 168],
  Bicycle: [96, 158, 203, 241, 287, 334],
  Ferry: [31, 9, 14, 24, 30, 33],
};
const rows = Object.entries(trips).flatMap(([way, counts]) =>
  counts.map((count, i) => ({ way, year: years[i], count })),
);

const chapters = [
  { year: 2019, way: "Bus", text: "Buses carry the most people." },
  { year: 2020, way: "Bicycle", text: "Everything falls. Cycling grows by two thirds." },
  { year: 2023, way: "Metro", text: "The metro is nearly back where it was." },
  { year: 2024, way: "Bicycle", text: "One trip in four is now by bicycle." },
];

export default function BarRaceChartStory() {
  const [step, setStep] = useState(0);
  const [way, setWay] = useState<string | null>("Bus");

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <ol className="grid gap-2 sm:grid-cols-2">
        {chapters.map((chapter) => {
          const here = years[step] === chapter.year;
          return (
            <li key={chapter.year}>
              <Button
                variant={here ? "secondary" : "outline"}
                aria-current={here ? "step" : undefined}
                className="h-full w-full items-start justify-start whitespace-normal rounded-lg py-2 text-start"
                onClick={() => {
                  setStep(years.indexOf(chapter.year));
                  setWay(chapter.way);
                }}
              >
                <span>
                  {chapter.year}: {chapter.text}
                </span>
              </Button>
            </li>
          );
        })}
      </ol>
      <BarRaceChart
        data={rows}
        index="year"
        nameKey="way"
        valueKey="count"
        valueLabel="Thousands of trips a day"
        timeLabel="Year"
        step={step}
        onStepChange={setStep}
        value={way}
        onValueChange={setWay}
        label="How people get around the city"
        locale="en-US"
      />
    </div>
  );
}
