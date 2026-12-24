"use client";

import { Badge, useInterval } from "glowyx-ui";
import { useState } from "react";

const steps = ["Waiting", "Building", "Testing", "Done"] as const;
const jobs = ["Website", "Mobile app", "Handbook"];

/** Stands in for your server: each job is a step behind the one before. */
async function askServer(turn: number) {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return jobs.map((_, job) => Math.max(0, Math.min(steps.length - 1, turn - job)));
}

export default function UseIntervalBasic() {
  const [turn, setTurn] = useState(1);
  const [progress, setProgress] = useState([0, 0, 0]);
  const finished = progress.every((step) => step === steps.length - 1);

  // The promise it returns keeps the next question back until this one is answered.
  useInterval(
    async () => {
      setProgress(await askServer(turn));
      setTurn(turn + 1);
    },
    finished ? null : 2000,
  );

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <ul className="divide-y divide-border rounded-lg border border-border text-sm">
        {jobs.map((job, index) => {
          const step = steps[progress[index] ?? 0];
          return (
            <li key={job} className="flex items-center justify-between gap-4 px-4 py-3">
              {job}
              <Badge variant={step === "Done" ? "success" : "secondary"}>{step}</Badge>
            </li>
          );
        })}
      </ul>
      <p role="status" className="text-muted-foreground text-sm">
        {finished ? "All jobs are done." : "Asks again every two seconds."}
      </p>
    </div>
  );
}
