import { NextLink, PreviousLink, PreviousNext } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type previousNext from "../content/items/previous-next.ts";

export default function PreviousNextVariant({ variant, size }: CombinationOf<typeof previousNext>) {
  return (
    <div className="w-120 max-w-full">
      <PreviousNext label={`Chapters, ${variant}, ${size}`} variant={variant} size={size}>
        <PreviousLink href="#one" title="The house by the weir" />
        <NextLink href="#three" title="High water" />
      </PreviousNext>
    </div>
  );
}
