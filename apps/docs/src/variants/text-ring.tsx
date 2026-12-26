import { TextRing } from "glowyx-ui";
import { Leaf } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type textRing from "../content/items/text-ring.ts";

export default function TextRingVariant(props: CombinationOf<typeof textRing>) {
  return (
    <TextRing text="Grown outdoors" spin="hover" {...props}>
      <Leaf aria-hidden="true" />
    </TextRing>
  );
}
