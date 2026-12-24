import { AlertActions, AlertClose, AlertTitle, Button, DismissibleAlert } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type alertActions from "../content/items/alert-actions.ts";

export default function AlertActionsVariant({
  variant,
  appearance,
  size,
  placement,
}: CombinationOf<typeof alertActions>) {
  return (
    <DismissibleAlert
      variant={variant}
      appearance={appearance}
      size={size}
      // Part of the page here, so that none of them is announced.
      role="none"
      className="w-80 max-w-full"
    >
      <AlertTitle>Backup stopped</AlertTitle>
      <AlertActions placement={placement}>
        <Button size="sm" variant="outline">
          Retry
        </Button>
      </AlertActions>
      <AlertClose />
    </DismissibleAlert>
  );
}
