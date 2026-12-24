import { InlineMessage } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type inlineMessage from "../content/items/inline-message.ts";

const texts = {
  default: "Edited yesterday",
  info: "Only you can see this",
  success: "Saved",
  warning: "Two seats left",
  error: "Not sent",
  loading: "Saving",
};

export default function InlineMessageVariant({ tone, size }: CombinationOf<typeof inlineMessage>) {
  return (
    <InlineMessage tone={tone} size={size}>
      {texts[tone]}
    </InlineMessage>
  );
}
