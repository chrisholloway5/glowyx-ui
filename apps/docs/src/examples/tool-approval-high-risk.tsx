import {
  ToolApproval,
  ToolApprovalActions,
  ToolApprovalDetail,
  ToolApprovalDetails,
  ToolApprovalReceipt,
  ToolApprovalTitle,
} from "glowyx-ui";

export default function ToolApprovalHighRisk() {
  return (
    <ToolApproval risk="high" reversible={false} confirmText="orders-2024" className="max-w-lg">
      <ToolApprovalTitle>Delete a table from the database</ToolApprovalTitle>
      <ToolApprovalReceipt />
      <ToolApprovalDetails>
        <ToolApprovalDetail label="Table" value="orders-2024" />
        <ToolApprovalDetail label="Rows" value="18,402" />
        <ToolApprovalDetail label="Backup" value="None" />
      </ToolApprovalDetails>
      <ToolApprovalActions />
    </ToolApproval>
  );
}
