import { PlayPauseIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type playPauseIcon from "../content/items/play-pause-icon.ts";

export default function PlayPauseIconVariant({
  state,
  ...props
}: CombinationOf<typeof playPauseIcon>) {
  return <PlayPauseIcon {...props} on={state === "on"} />;
}
