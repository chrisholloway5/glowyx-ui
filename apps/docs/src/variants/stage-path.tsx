import { StagePath } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/stage-path.ts";

const stages = [
  { id: "new", label: "New" },
  { id: "offer", label: "Offer" },
  { id: "signed", label: "Signed" },
];

export default function StagePathVariant({ size, state }: CombinationOf<typeof entry>) {
  return (
    <StagePath
      stages={stages}
      defaultValue="offer"
      size={size}
      readOnly={state === "read only"}
      locale="en-US"
    />
  );
}
