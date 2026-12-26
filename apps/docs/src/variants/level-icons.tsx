import { BatteryLevelIcon, SignalLevelIcon, WifiLevelIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type levelIcons from "../content/items/level-icons.ts";

const levels = { unknown: null, empty: 0, low: 0.15, half: 0.5, full: 1 };

export default function LevelIconsVariant({
  icon,
  level,
  state,
  size,
}: CombinationOf<typeof levelIcons>) {
  if (icon === "battery") {
    return <BatteryLevelIcon level={levels[level]} charging={state === "charging"} size={size} />;
  }
  const Icon = icon === "wifi" ? WifiLevelIcon : SignalLevelIcon;
  return (
    <Icon
      level={levels[level]}
      off={state === "off"}
      searching={state === "searching"}
      size={size}
    />
  );
}
