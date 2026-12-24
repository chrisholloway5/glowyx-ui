import {
  ToolApproval,
  ToolApprovalActions,
  ToolApprovalDetails,
  ToolApprovalReceipt,
  ToolApprovalTitle,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const long = Array.from({ length: 60 }, (_, i) => `rm -r build/part-${i + 1}/${"x".repeat(90)}`);

function LongCommand() {
  return (
    <div style={{ width: 288 }}>
      <ToolApproval>
        <ToolApprovalTitle>Run a command</ToolApprovalTitle>
        <ToolApprovalReceipt />
        <ToolApprovalDetails data-testid="details">{long.join("\n")}</ToolApprovalDetails>
        <ToolApprovalActions />
      </ToolApproval>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<LongCommand />);
