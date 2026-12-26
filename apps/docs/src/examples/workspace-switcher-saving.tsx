"use client";

import { WorkspaceSwitcher, WorkspaceSwitcherContent, WorkspaceSwitcherTrigger } from "glowyx-ui";
import { useState } from "react";

const teams = [
  { id: "harbour", name: "Harbour Team", detail: "12 people" },
  { id: "lakeside", name: "Lakeside Clinic", detail: "38 people" },
  { id: "night", name: "Night Shift", detail: "Can't be reached" },
];

/** Stands for your server, which doesn't let anybody into the last team. */
async function signInTo(id: string) {
  await new Promise((resolve) => setTimeout(resolve, 1500));
  if (id === "night") throw new Error("Night Shift can't be reached right now.");
}

export default function WorkspaceSwitcherSaving() {
  const [problem, setProblem] = useState("");
  return (
    <div className="flex w-full max-w-64 flex-col gap-2">
      <WorkspaceSwitcher
        items={teams}
        defaultValue="harbour"
        onValueChange={(id) => {
          setProblem("");
          return signInTo(id);
        }}
        onError={(error) => setProblem((error as Error).message)}
      >
        <WorkspaceSwitcherTrigger variant="outline" className="w-full" />
        <WorkspaceSwitcherContent />
      </WorkspaceSwitcher>
      <p role="alert" className="min-h-5 text-destructive text-sm">
        {problem}
      </p>
    </div>
  );
}
