"use client";

import { Button, StagePath } from "glowyx-ui";
import { useState } from "react";

export default function StagePathNeeds() {
  const [budget, setBudget] = useState(false);
  const stages = [
    { id: "applied", label: "Applied" },
    {
      id: "interview",
      label: "Interview",
      usualDays: 7,
      needs: [
        { id: "notes", label: "Notes written", done: true },
        { id: "salary", label: "Salary agreed", done: budget },
      ],
    },
    { id: "offer", label: "Offer" },
    { id: "hired", label: "Hired" },
  ];
  return (
    <div className="flex w-full flex-col items-start gap-3">
      <StagePath
        stages={stages}
        defaultValue="interview"
        since="2026-04-01T09:00:00Z"
        locale="en-US"
        className="w-full"
      />
      <Button size="sm" variant="secondary" onClick={() => setBudget(!budget)}>
        {budget ? "Take the salary back" : "Agree the salary"}
      </Button>
    </div>
  );
}
