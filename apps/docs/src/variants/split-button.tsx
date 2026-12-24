import { MenuItem, SplitButton, SplitButtonAction, SplitButtonMenu } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type splitButton from "../content/items/split-button.ts";

const ways = { now: "Send now", later: "Send tomorrow" };

export default function SplitButtonVariant({
  variant,
  size,
  mode,
  state,
}: CombinationOf<typeof splitButton>) {
  const remember = mode === "remember";
  return (
    <SplitButton
      aria-label="Send"
      variant={variant}
      size={size}
      loading={state === "loading"}
      disabled={state === "disabled"}
      items={remember ? ways : undefined}
    >
      <SplitButtonAction disabled={state === "main disabled"}>
        {remember ? undefined : "Send now"}
      </SplitButtonAction>
      <SplitButtonMenu label="More ways to send">
        {remember ? undefined : <MenuItem>Send tomorrow</MenuItem>}
      </SplitButtonMenu>
    </SplitButton>
  );
}
