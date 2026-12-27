"use client";

import { RadialBarChart } from "glowyx-ui";
import { useState } from "react";

const projects = [
  { project: "Website", hours: 6.5, note: "The new start page is done." },
  { project: "Handbook", hours: 3, note: "Two chapters are left." },
  { project: "Newsletter", hours: 2.5, note: "It goes out on Friday." },
];

export default function RadialBarChartSelectable() {
  const [project, setProject] = useState<string | null>("Website");
  const picked = projects.find((each) => each.project === project);

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <RadialBarChart
        data={projects}
        index="project"
        series={{ key: "hours", label: "Time" }}
        value={project}
        onValueChange={setProject}
        format={{ style: "unit", unit: "hour" }}
        label="Time by project this week"
        locale="en-US"
      />
      <p className="text-center text-muted-foreground text-sm">
        {picked ? picked.note : "Pick a project to see how it goes."}
      </p>
    </div>
  );
}
