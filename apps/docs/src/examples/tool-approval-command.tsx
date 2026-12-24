import {
  ToolApproval,
  ToolApprovalActions,
  ToolApprovalDetails,
  ToolApprovalReceipt,
  ToolApprovalTitle,
} from "glowyx-ui";

/** The narrowest first. The last one is never chosen for people. */
const scopes = [
  { value: "once", label: "Allow once", description: "Only this command." },
  {
    value: "chat",
    label: "Allow in this chat",
    description: "Every npm command until this chat ends.",
  },
  {
    value: "folder",
    label: "Always allow here",
    description: "Every npm command in the folder “shop”, in all chats.",
  },
];

export default function ToolApprovalCommand() {
  return (
    <ToolApproval risk="low" scopes={scopes} className="max-w-lg">
      <ToolApprovalTitle>Run a command in “shop”</ToolApprovalTitle>
      <ToolApprovalReceipt />
      <ToolApprovalDetails>
        npm install --save-dev vitest @testing-library/react @testing-library/user-event && npm run
        test -- --run
      </ToolApprovalDetails>
      <ToolApprovalActions />
    </ToolApproval>
  );
}
