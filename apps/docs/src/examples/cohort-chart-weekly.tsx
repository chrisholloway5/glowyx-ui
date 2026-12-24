"use client";

import { CohortChart } from "glowyx-ui";
import { useState } from "react";

const learners = [
  {
    label: "6 January",
    size: 420,
    values: [420, 281, 235, 210, 193, 181, 172, 164, 160, 155, 151, 149],
  },
  {
    label: "13 January",
    size: 388,
    values: [388, 256, 210, 190, 171, 159, 151, 147, 140, 136, 132],
  },
  { label: "20 January", size: 451, values: [451, 311, 262, 235, 216, 203, 194, 185, 180, 176] },
  { label: "27 January", size: 405, values: [405, 284, 239, null, 198, 186, 178, 170, 166] },
  { label: "3 February", size: 512, values: [512, 369, 317, 287, 266, 251, 241, 230] },
  { label: "10 February", size: 476, values: [476, 352, 300, 271, 252, 238, 229] },
  { label: "17 February", size: 498, values: [498, 374, 324, 294, 274, 259] },
  { label: "24 February", size: 533, values: [533, 405, 352, 320, 298] },
  { label: "3 March", size: 547, values: [547, 421, 366, 334] },
  { label: "10 March", size: 561, values: [561, 438, 381] },
  { label: "17 March", size: 540, values: [540, 427] },
  { label: "24 March", size: 588, values: [588] },
];

export default function CohortChartWeekly() {
  const [week, setWeek] = useState<string | null>("3 February");

  return (
    <CohortChart
      data={learners}
      value={week}
      onValueChange={setWeek}
      partialLast
      periodLabel="Week"
      indexLabel="Started"
      sizeLabel="Learners"
      partialLabel="Week still running"
      noValueLabel="Not recorded"
      size="sm"
      label="Learners who still practise, by the week they started"
      locale="en-US"
      className="mx-auto"
    />
  );
}
