import { ConversationMarker } from "glowyx-ui";
import { ArrowRightLeft, Cpu } from "lucide-react";

export default function ConversationMarkerHandoff() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4 text-sm">
      <p className="max-w-[85%] self-end rounded-lg bg-muted px-3 py-2">
        I was charged twice for the same order.
      </p>
      <ConversationMarker icon={<ArrowRightLeft />}>
        Passed on to the billing agent, who can see payments and send money back
      </ConversationMarker>
      <p>I can see both payments. The second one is on its way back to you.</p>
      <ConversationMarker variant="note" icon={<Cpu />}>
        Changed to Nova 3
      </ConversationMarker>
      <p>Is there anything else I can do for you?</p>
    </div>
  );
}
