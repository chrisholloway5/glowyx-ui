"use client";

import { DecisionBox } from "glowyx-ui";

const reasons = [
  { id: "cover", label: "Nobody can cover" },
  { id: "dates", label: "The dates clash" },
  { id: "notice", label: "Too short notice" },
];

export default function DecisionBoxReason() {
  return (
    <DecisionBox
      className="max-w-md"
      subject="the holiday of Ben"
      reasons={reasons}
      onDecide={async (decision) => {
        if (decision === "no") throw new Error("The calendar is closed. Try again tomorrow.");
      }}
    />
  );
}
