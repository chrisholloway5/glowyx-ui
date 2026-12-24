import { SaveStatus } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type saveStatus from "../content/items/save-status.ts";

export default function SaveStatusVariant({
  variant,
  size,
  status,
}: CombinationOf<typeof saveStatus>) {
  return (
    <SaveStatus
      variant={variant}
      size={size}
      status={status}
      savedAt={status === "saved" ? "2026-12-24T10:42:00Z" : null}
      timeZone="UTC"
      onRetry={() => {}}
    />
  );
}
