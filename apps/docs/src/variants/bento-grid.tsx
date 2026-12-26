import { BentoTile, BentoTileMedia, BentoTileText, SamplePicture } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type bentoGrid from "../content/items/bento-grid.ts";

export default function BentoGridVariant({ variant, placement }: CombinationOf<typeof bentoGrid>) {
  return (
    <BentoTile variant={variant} className="min-h-72 w-md max-w-full">
      <BentoTileMedia placement={placement}>
        <SamplePicture scene="harbour" label="" />
      </BentoTileMedia>
      <BentoTileText
        title="The whole harbour"
        description="Which boats are out, and which are due back."
      />
    </BentoTile>
  );
}
