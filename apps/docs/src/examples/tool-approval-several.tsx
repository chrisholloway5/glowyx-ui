"use client";

import {
  Button,
  ToolApproval,
  ToolApprovalActions,
  ToolApprovalDetails,
  ToolApprovalReceipt,
  type ToolApprovalStatus,
  ToolApprovalTitle,
} from "glowyx-ui";
import { useState } from "react";

const requests = [
  { id: "read", title: "Read a file", command: "src/pages/prices.tsx" },
  { id: "write", title: "Change a file", command: "src/data/prices.json" },
  { id: "test", title: "Run the tests", command: "npm test -- prices" },
];

export default function ToolApprovalSeveral() {
  const [answers, setAnswers] = useState<Record<string, ToolApprovalStatus>>({});
  const open = requests.filter(({ id }) => !answers[id]);
  const answer = (ids: string[], status: ToolApprovalStatus) =>
    setAnswers((all) => ({ ...all, ...Object.fromEntries(ids.map((id) => [id, status])) }));
  const answerAll = (status: ToolApprovalStatus) =>
    answer(
      open.map(({ id }) => id),
      status,
    );

  return (
    <section
      aria-label="Requests of the assistant"
      className="flex w-full max-w-lg flex-col gap-2.5"
    >
      {requests.map(({ id, title, command }) => (
        <ToolApproval
          key={id}
          size="sm"
          status={answers[id] ?? "waiting"}
          onAllow={() => answer([id], "allowed")}
          onDeny={() => answer([id], "denied")}
        >
          <ToolApprovalTitle>{title}</ToolApprovalTitle>
          <ToolApprovalReceipt by="you" />
          <ToolApprovalDetails>{command}</ToolApprovalDetails>
          <ToolApprovalActions />
        </ToolApproval>
      ))}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <p className="me-auto text-muted-foreground text-sm">
          {open.length > 0 ? `${open.length} of ${requests.length} wait for you` : "All answered"}
        </p>
        {open.length > 0 ? (
          <>
            <Button size="sm" variant="outline" onClick={() => answerAll("denied")}>
              Deny all
            </Button>
            <Button size="sm" onClick={() => answerAll("allowed")}>
              Allow all
            </Button>
          </>
        ) : (
          <Button size="sm" variant="outline" onClick={() => setAnswers({})}>
            Start again
          </Button>
        )}
      </div>
    </section>
  );
}
