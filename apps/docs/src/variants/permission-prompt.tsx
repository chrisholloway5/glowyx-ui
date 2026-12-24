import { PermissionPrompt } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type permissionPrompt from "../content/items/permission-prompt.ts";

export default function PermissionPromptVariant({
  variant,
  state,
  size,
}: CombinationOf<typeof permissionPrompt>) {
  return (
    <div className="w-[28rem] max-w-full">
      <PermissionPrompt
        permission="camera"
        variant={variant}
        size={size}
        state={state}
        title="Let the others see you"
        description="Your camera is on only during the call."
      >
        <p className="text-sm">The camera is ready</p>
      </PermissionPrompt>
    </div>
  );
}
