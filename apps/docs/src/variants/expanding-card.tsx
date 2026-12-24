import {
  CardContent,
  CardTitle,
  ExpandingCard,
  ExpandingCardClose,
  ExpandingCardContent,
  ExpandingCardPreview,
  ExpandingCardShared,
  ExpandingCardTitle,
  ExpandingCardTrigger,
  SeededArt,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type expandingCard from "../content/items/expanding-card.ts";

/** The card, named after its size: the views of a whole table can't be open at once. */
export default function ExpandingCardVariant({ size }: CombinationOf<typeof expandingCard>) {
  return (
    <ExpandingCard size={size}>
      <ExpandingCardPreview className="w-52 gap-3 pt-0 pb-4">
        <ExpandingCardShared name="art" className="aspect-video">
          <SeededArt seed="Harbour" variant="hills" className="size-full" />
        </ExpandingCardShared>
        <CardContent className="px-4">
          <CardTitle className="text-base">
            <ExpandingCardTrigger>{`Opens as ${size}`}</ExpandingCardTrigger>
          </CardTitle>
        </CardContent>
      </ExpandingCardPreview>
      <ExpandingCardContent>
        <ExpandingCardClose />
        <ExpandingCardShared name="art" className="aspect-video max-h-[60dvh]">
          <SeededArt seed="Harbour" variant="hills" className="size-full" />
        </ExpandingCardShared>
        <ExpandingCardTitle className="p-6">{`Opened as ${size}`}</ExpandingCardTitle>
      </ExpandingCardContent>
    </ExpandingCard>
  );
}
