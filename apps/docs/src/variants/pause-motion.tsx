import { MotionScope, PauseMotionButton } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type pauseMotion from "../content/items/pause-motion.ts";

export default function PauseMotionVariant({
  variant,
  size,
  iconOnly,
  state,
}: CombinationOf<typeof pauseMotion>) {
  return (
    <MotionScope defaultPaused={state === "paused"}>
      <PauseMotionButton variant={variant} size={size} iconOnly={iconOnly} />
    </MotionScope>
  );
}
