"use client";

import {
  ToolApproval,
  ToolApprovalActions,
  ToolApprovalDetail,
  ToolApprovalDetails,
  ToolApprovalReceipt,
  ToolApprovalTitle,
} from "glowyx-ui";
import { useState } from "react";

const input = {
  to: "team@example.com",
  subject: "Moving the launch",
  body: "Hello all,\nthe launch moves from the 14th to the 21st. Everything else stays.",
};

export default function ToolApprovalEditFirst() {
  const [sent, setSent] = useState<string>();
  return (
    <div className="flex w-full max-w-lg flex-col gap-3 text-sm">
      <ToolApproval
        risk="medium"
        reversible={false}
        // Only what people corrected is in values.
        onAllow={({ values }) => setSent({ ...input, ...values }.subject)}
      >
        <ToolApprovalTitle>Send an email to the team</ToolApprovalTitle>
        <ToolApprovalReceipt />
        <ToolApprovalDetails>
          <ToolApprovalDetail label="To" value={input.to} />
          <ToolApprovalDetail label="Subject" name="subject" value={input.subject} editable />
          <ToolApprovalDetail label="Message" name="body" value={input.body} editable multiline />
        </ToolApprovalDetails>
        <ToolApprovalActions />
      </ToolApproval>
      {sent && <p>Sent: “{sent}”</p>}
    </div>
  );
}
