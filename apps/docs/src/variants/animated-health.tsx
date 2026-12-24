import {
  AnimatedAppleIcon,
  AnimatedBandageIcon,
  AnimatedDropletIcon,
  AnimatedDumbbellIcon,
  AnimatedHeartPulseIcon,
  AnimatedLeafIcon,
  AnimatedPawIcon,
  AnimatedPillIcon,
  AnimatedRunningIcon,
  AnimatedStethoscopeIcon,
  AnimatedSyringeIcon,
  AnimatedToothIcon,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type animatedHealth from "../content/items/animated-health.ts";

const icons = {
  "heart-pulse": AnimatedHeartPulseIcon,
  stethoscope: AnimatedStethoscopeIcon,
  pill: AnimatedPillIcon,
  syringe: AnimatedSyringeIcon,
  tooth: AnimatedToothIcon,
  bandage: AnimatedBandageIcon,
  dumbbell: AnimatedDumbbellIcon,
  running: AnimatedRunningIcon,
  apple: AnimatedAppleIcon,
  droplet: AnimatedDropletIcon,
  leaf: AnimatedLeafIcon,
  paw: AnimatedPawIcon,
};

export default function AnimatedHealthVariant({
  icon,
  ...props
}: CombinationOf<typeof animatedHealth>) {
  const Icon = icons[icon];
  return <Icon {...props} />;
}
