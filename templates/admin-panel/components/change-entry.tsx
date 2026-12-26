import { type ActivityEntry, Button } from "glowyx-ui";
import { undoOne } from "@/lib/act";
import type { Change } from "@/lib/types";

/**
 * A change as a line of a history. With `mayUndo` it has a button that takes it back, and `ofOne` leaves out
 * what it was done to, where the whole history is that of one record.
 */
export function entryOf(
  change: Change,
  { mayUndo = false, ofOne = false }: { mayUndo?: boolean; ofOne?: boolean } = {},
): ActivityEntry {
  const { id, at, by, did, to, count, fields, undone, canUndo } = change;
  return {
    id,
    actor: by ? { name: by } : null,
    action: ofOne && count > 1 ? `${did}, with ${count - 1} more` : did,
    // Several orders in a row are "5 orders".
    ...(!ofOne && { target: { ...to, ...(/^\d+$/.test(to.label) && { plural: "orders" }) } }),
    time: at,
    ...(fields.length > 0 && { changes: [...fields] }),
    ...(undone
      ? { detail: <span className="text-muted-foreground">Taken back</span> }
      : canUndo &&
        mayUndo && {
          detail: (
            <Button variant="outline" size="sm" onClick={() => void undoOne(change)}>
              Take back
            </Button>
          ),
        }),
  };
}
