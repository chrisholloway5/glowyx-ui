import { Reasoning, ReasoningContent, ReasoningTrigger } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type reasoning from "../content/items/reasoning.ts";

export default function ReasoningVariant({
  variant,
  size,
  status,
  open,
}: CombinationOf<typeof reasoning>) {
  return (
    <div className="w-64 max-w-full">
      <Reasoning variant={variant} size={size} status={status} duration={12_000} defaultOpen={open}>
        <ReasoningTrigger />
        <ReasoningContent>The 9:30 boat gives them five hours on the island.</ReasoningContent>
      </Reasoning>
    </div>
  );
}
