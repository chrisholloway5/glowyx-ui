import { InlineMessage } from "glowyx-ui";

export default function InlineMessageTones() {
  return (
    <div className="flex flex-col items-start gap-2">
      <InlineMessage>Last edited yesterday</InlineMessage>
      <InlineMessage tone="info">Only you can see this</InlineMessage>
      <InlineMessage tone="success">Domain connected</InlineMessage>
      <InlineMessage tone="warning">Two seats left</InlineMessage>
      <InlineMessage tone="error">
        Couldn't reach the printer. <a href="#printers">Check its address</a>
      </InlineMessage>
      <InlineMessage tone="loading">Looking for updates</InlineMessage>
    </div>
  );
}
