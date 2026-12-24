import { VolumeIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type volumeIcon from "../content/items/volume-icon.ts";

const levels = { none: 0, low: 0.3, high: 1, muted: 1 };

export default function VolumeIconVariant({ level, ...props }: CombinationOf<typeof volumeIcon>) {
  return <VolumeIcon {...props} level={levels[level]} muted={level === "muted"} />;
}
