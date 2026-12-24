import { Message, MessageContent } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type message from "../content/items/message.ts";

const texts = {
  user: "Is the museum open on Mondays?",
  assistant: "Yes, from ten to six. On the first Monday of the month it is free.",
  system: "The answers are written by a machine. Check what matters.",
};

export default function MessageVariant({
  from,
  variant,
  size,
  status,
}: CombinationOf<typeof message>) {
  return (
    <Message from={from} size={size} status={status} className="w-72 max-w-full">
      <MessageContent variant={variant}>{status === "running" ? null : texts[from]}</MessageContent>
    </Message>
  );
}
