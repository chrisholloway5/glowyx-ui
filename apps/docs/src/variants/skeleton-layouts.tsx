import {
  Avatar,
  AvatarFallback,
  Badge,
  SkeletonCards,
  SkeletonFit,
  SkeletonRows,
  SkeletonText,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type skeletonLayouts from "../content/items/skeleton-layouts.ts";

export default function SkeletonLayoutsVariant({
  shape,
  media,
  size,
  animation,
}: CombinationOf<typeof skeletonLayouts>) {
  return (
    <div className="w-60">
      {shape === "text" && <SkeletonText size={size} animation={animation} />}
      {shape === "rows" && media !== "top" && (
        <SkeletonRows rows={3} media={media} lines={2} animation={animation} />
      )}
      {shape === "cards" && (
        <SkeletonCards
          count={1}
          media={media === "top" ? "top" : "none"}
          minWidth="12rem"
          animation={animation}
        />
      )}
      {shape === "fit" && (
        <SkeletonFit loading animation={animation}>
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarFallback>SN</AvatarFallback>
            </Avatar>
            <div>
              <p>Sample Name</p>
              <Badge>Member</Badge>
            </div>
          </div>
        </SkeletonFit>
      )}
    </div>
  );
}
