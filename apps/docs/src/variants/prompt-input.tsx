import {
  PromptInput,
  PromptInputAttach,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type promptInput from "../content/items/prompt-input.ts";

const nothing = () => {};

export default function PromptInputVariant({
  variant,
  size,
  status,
  state,
}: CombinationOf<typeof promptInput>) {
  return (
    <PromptInput
      variant={variant}
      size={size}
      status={status}
      disabled={state === "disabled"}
      defaultValue={status === "submitted" ? "" : "Plan a day in Porto"}
      onStop={nothing}
      onFiles={nothing}
      className="w-72 max-w-full"
    >
      <PromptInputTextarea placeholder="Ask something else" />
      <PromptInputToolbar>
        <PromptInputAttach />
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}
