import {
  ToolApproval,
  ToolApprovalActions,
  ToolApprovalDetail,
  ToolApprovalDetails,
  ToolApprovalReceipt,
  ToolApprovalTitle,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type toolApproval from "../content/items/tool-approval.ts";

export default function ToolApprovalVariant(props: CombinationOf<typeof toolApproval>) {
  return (
    <div className="w-72 max-w-full">
      <ToolApproval {...props}>
        <ToolApprovalTitle>Move 12 files</ToolApprovalTitle>
        <ToolApprovalReceipt by={props.status === "expired" ? undefined : "Ana"} />
        <ToolApprovalDetails>
          <ToolApprovalDetail label="To" value="archive/2025" />
        </ToolApprovalDetails>
        <ToolApprovalActions />
      </ToolApproval>
    </div>
  );
}
