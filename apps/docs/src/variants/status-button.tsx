import { StatusButton, type StatusButtonProps } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type statusButton from "../content/items/status-button.ts";

const states: Record<CombinationOf<typeof statusButton>["state"], StatusButtonProps> = {
  idle: {},
  pending: { status: "pending" },
  progress: { status: "pending", progress: 0.6 },
  success: { status: "success" },
  error: { status: "error" },
  disabled: { disabled: true },
};

export default function StatusButtonVariant({
  state,
  ...props
}: CombinationOf<typeof statusButton>) {
  return (
    <StatusButton
      {...props}
      {...states[state]}
      delay={0}
      resetAfter={Number.POSITIVE_INFINITY}
      pendingLabel="Saving"
      successLabel="Saved"
      errorLabel="Try again"
    >
      Save
    </StatusButton>
  );
}
