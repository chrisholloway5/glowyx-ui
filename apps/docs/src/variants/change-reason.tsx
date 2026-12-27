import { Button, ChangeReasonDialog } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/change-reason.ts";

export default function ChangeReasonVariant({ size }: CombinationOf<typeof entry>) {
  return (
    <ChangeReasonDialog size={size} changes={[{ label: "Price", before: "€320", after: "€345" }]}>
      <Button variant="outline">Change price ({size})</Button>
    </ChangeReasonDialog>
  );
}
