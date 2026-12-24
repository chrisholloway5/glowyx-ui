import {
  Button,
  FloatingCard,
  FloatingCardActions,
  FloatingCardClose,
  FloatingCardDescription,
  FloatingCardMedia,
  FloatingCardTitle,
  ImagePlaceholder,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type floatingCard from "../content/items/floating-card.ts";

export default function FloatingCardVariant({
  position,
  layout,
  size,
  media,
}: CombinationOf<typeof floatingCard>) {
  return (
    <div className="relative h-96 w-[26rem] max-w-full rounded-lg border border-border border-dashed">
      <FloatingCard
        strategy="absolute"
        defaultOpen
        position={position}
        layout={layout}
        size={size}
        // One page draws all of them, and each region needs a name of its own.
        label={`${position}, ${layout}, ${size}, ${media}`}
      >
        {media === "picture" && (
          <FloatingCardMedia>
            <ImagePlaceholder tone="brand" size="sm" />
          </FloatingCardMedia>
        )}
        <FloatingCardTitle>Boards are here</FloatingCardTitle>
        <FloatingCardDescription>
          See your work in columns and drag it along.
        </FloatingCardDescription>
        <FloatingCardActions>
          <Button size="sm">Take a look</Button>
        </FloatingCardActions>
        <FloatingCardClose />
      </FloatingCard>
    </div>
  );
}
