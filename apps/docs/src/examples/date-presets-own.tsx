"use client";

import { type DatePresetOption, DatePresets } from "glowyx-ui";

// A term is in the school year that is running: until July that began last year.
const yearOf = (today: string) => Number(today.slice(0, 4)) - (today.slice(5) < "08-01" ? 1 : 0);

const terms: DatePresetOption[] = [
  {
    id: "autumn",
    label: "Autumn term",
    range: (today) => ({ start: `${yearOf(today)}-09-01`, end: `${yearOf(today)}-12-18` }),
  },
  {
    id: "spring",
    label: "Spring term",
    range: (today) => ({ start: `${yearOf(today) + 1}-01-05`, end: `${yearOf(today) + 1}-03-27` }),
  },
  {
    id: "summer",
    label: "Summer term",
    range: (today) => ({ start: `${yearOf(today) + 1}-04-13`, end: `${yearOf(today) + 1}-07-17` }),
  },
  {
    id: "school-year",
    label: "Whole school year",
    range: (today) => ({ start: `${yearOf(today)}-09-01`, end: `${yearOf(today) + 1}-07-17` }),
  },
];

export default function DatePresetsOwn() {
  return <DatePresets presets={terms} label="Term" className="w-full max-w-52" />;
}
