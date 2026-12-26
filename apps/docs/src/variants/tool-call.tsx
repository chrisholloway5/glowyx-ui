import {
  ToolCall,
  ToolCallContent,
  ToolCallError,
  ToolCallInput,
  ToolCallOutput,
  ToolCallTrigger,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type toolCall from "../content/items/tool-call.ts";

export default function ToolCallVariant({ variant, status, open }: CombinationOf<typeof toolCall>) {
  return (
    <div className="w-64 max-w-full">
      <ToolCall name="get_tides" variant={variant} status={status} defaultOpen={open}>
        <ToolCallTrigger title="Tides" summary={status === "done" ? "at 10:42" : undefined} />
        <ToolCallError message="Timed out." />
        <ToolCallContent>
          <ToolCallInput value={{ harbour: "Whitby" }} />
          <ToolCallOutput value={status === "done" ? "10:42, 23:05" : undefined} />
        </ToolCallContent>
      </ToolCall>
    </div>
  );
}
