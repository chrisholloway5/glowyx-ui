import {
  ToolApproval,
  ToolApprovalActions,
  ToolApprovalDetail,
  ToolApprovalDetails,
  ToolApprovalReceipt,
  ToolApprovalTitle,
} from "glowyx-ui";

export default function ToolApprovalBasic() {
  return (
    <ToolApproval risk="medium" reversible={false} className="max-w-lg">
      <ToolApprovalTitle>Send an email to a customer</ToolApprovalTitle>
      <ToolApprovalReceipt />
      <ToolApprovalDetails>
        <ToolApprovalDetail label="To" value="orders@example.com" />
        <ToolApprovalDetail label="Subject" value="Your parcel leaves tomorrow" />
        <ToolApprovalDetail
          label="Message"
          value="Hello Mara, the shelf is packed and leaves us tomorrow morning. You will get a tracking number by noon."
        />
      </ToolApprovalDetails>
      <ToolApprovalActions />
    </ToolApproval>
  );
}
