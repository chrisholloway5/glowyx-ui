import { DraftNotice } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/draft-notice.ts";

export default function DraftNoticeVariant({ variant, size }: CombinationOf<typeof entry>) {
  return (
    <DraftNotice
      variant={variant}
      size={size}
      draft={{ savedAt: "2026-05-05T14:20:00Z" }}
      now="2026-05-07T10:00:00Z"
      onContinue={() => {}}
      onDiscard={() => {}}
    />
  );
}
