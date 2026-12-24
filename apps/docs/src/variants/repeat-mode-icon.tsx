import { RepeatModeIcon, ShuffleToggleIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type repeatModeIcon from "../content/items/repeat-mode-icon.ts";

export default function RepeatModeIconVariant({
  icon,
  showDot,
  size,
  weight,
}: CombinationOf<typeof repeatModeIcon>) {
  const props = { showDot, size, weight };
  switch (icon) {
    case "repeat-off":
      return <RepeatModeIcon {...props} />;
    case "repeat-all":
      return <RepeatModeIcon {...props} mode="all" />;
    case "repeat-one":
      return <RepeatModeIcon {...props} mode="one" />;
    default:
      return <ShuffleToggleIcon {...props} on={icon === "shuffle-on"} />;
  }
}
