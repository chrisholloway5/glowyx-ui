import { LikeButton } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type likeButton from "../content/items/like-button.ts";

export default function LikeButtonVariant({
  count,
  state,
  ...props
}: CombinationOf<typeof likeButton>) {
  return (
    <LikeButton
      {...props}
      defaultCount={count === "with" ? 128 : undefined}
      defaultPressed={state === "on"}
      disabled={state === "disabled"}
    />
  );
}
