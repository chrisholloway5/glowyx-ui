import {
  DataTableBulkBar,
  type DataTableBulkSelection,
  type DataTableModel,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  SelectionBarAction,
} from "glowyx-ui";
import { Ban, CirclePause, ListChecks } from "lucide-react";
import { site } from "@/content/site";
import { holdReasons } from "@/lib/orders";
import type { HoldReason, Order } from "@/lib/types";

/** The bar below the list while orders are picked: what can be done to all of them at once. */
export function OrdersBulk({
  table,
  letters,
  onStep,
  onHold,
  onCancel,
}: {
  table: DataTableModel<Order>;
  letters: boolean;
  onStep: (selection: DataTableBulkSelection) => Promise<unknown>;
  onHold: (selection: DataTableBulkSelection, reason: HoldReason) => Promise<unknown>;
  onCancel: (selection: DataTableBulkSelection) => Promise<unknown>;
}) {
  return (
    <DataTableBulkBar table={table} locale={site.locale}>
      {(selection) => (
        <>
          <SelectionBarAction
            icon={<ListChecks />}
            shortcut={letters ? "E" : undefined}
            onClick={() => onStep(selection)}
          >
            Do the next step
          </SelectionBarAction>
          <Menu>
            <MenuTrigger render={<SelectionBarAction icon={<CirclePause />} />}>Hold</MenuTrigger>
            <MenuContent side="top">
              {Object.entries(holdReasons).map(([reason, words]) => (
                <MenuItem key={reason} onClick={() => void onHold(selection, reason as HoldReason)}>
                  {words}
                </MenuItem>
              ))}
            </MenuContent>
          </Menu>
          <SelectionBarAction
            icon={<Ban />}
            variant="destructive"
            onClick={() => onCancel(selection)}
          >
            Cancel
          </SelectionBarAction>
        </>
      )}
    </DataTableBulkBar>
  );
}
