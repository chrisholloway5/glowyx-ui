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

export default function ToolApprovalDenyWithReason() {
  const [reply, setReply] = useState<string>();
  return (
    <div className="flex w-full max-w-lg flex-col gap-3 text-sm">
      <ToolApproval
        denyWithReason
        reversible
        onDeny={({ reason }) =>
          setReply(reason ? `Understood. New plan: ${reason}` : "Understood. I leave it as it is.")
        }
      >
        <ToolApprovalTitle>Move a meeting</ToolApprovalTitle>
        <ToolApprovalReceipt />
        <ToolApprovalDetails>
          <ToolApprovalDetail label="Meeting" value="Weekly planning" />
          <ToolApprovalDetail label="From" value="Tuesday, 10:00" />
          <ToolApprovalDetail label="To" value="Friday, 16:30" />
        </ToolApprovalDetails>
        <ToolApprovalActions />
      </ToolApproval>
      <p role="status">{reply}</p>
    </div>
  );
}
