import {
  AnimatedCalendarIcon,
  AnimatedCompassIcon,
  AnimatedDashboardIcon,
  AnimatedFlagIcon,
  AnimatedGlobeIcon,
  AnimatedHomeIcon,
  AnimatedLayersIcon,
  AnimatedLogInIcon,
  AnimatedLogOutIcon,
  AnimatedMapPinIcon,
  AnimatedNewspaperIcon,
  AnimatedRouteIcon,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type animatedNavigation from "../content/items/animated-navigation.ts";

const icons = {
  home: AnimatedHomeIcon,
  dashboard: AnimatedDashboardIcon,
  compass: AnimatedCompassIcon,
  "map-pin": AnimatedMapPinIcon,
  globe: AnimatedGlobeIcon,
  route: AnimatedRouteIcon,
  layers: AnimatedLayersIcon,
  calendar: AnimatedCalendarIcon,
  flag: AnimatedFlagIcon,
  "log-in": AnimatedLogInIcon,
  "log-out": AnimatedLogOutIcon,
  newspaper: AnimatedNewspaperIcon,
};

export default function AnimatedNavigationVariant({
  icon,
  ...props
}: CombinationOf<typeof animatedNavigation>) {
  const Icon = icons[icon];
  return <Icon {...props} />;
}
