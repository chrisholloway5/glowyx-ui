import {
  AnimatedFaceScanIcon,
  AnimatedFingerprintIcon,
  AnimatedHandWaveIcon,
  AnimatedKeyIcon,
  AnimatedShieldAlertIcon,
  AnimatedShieldCheckIcon,
  AnimatedSmileIcon,
  AnimatedUserCheckIcon,
  AnimatedUserIcon,
  AnimatedUserPlusIcon,
  AnimatedUsersIcon,
  AnimatedUserXIcon,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type animatedPeople from "../content/items/animated-people.ts";

const icons = {
  user: AnimatedUserIcon,
  "user-plus": AnimatedUserPlusIcon,
  "user-check": AnimatedUserCheckIcon,
  "user-x": AnimatedUserXIcon,
  users: AnimatedUsersIcon,
  smile: AnimatedSmileIcon,
  "hand-wave": AnimatedHandWaveIcon,
  "shield-check": AnimatedShieldCheckIcon,
  "shield-alert": AnimatedShieldAlertIcon,
  key: AnimatedKeyIcon,
  fingerprint: AnimatedFingerprintIcon,
  "face-scan": AnimatedFaceScanIcon,
};

export default function AnimatedPeopleVariant({
  icon,
  ...props
}: CombinationOf<typeof animatedPeople>) {
  const Icon = icons[icon];
  return <Icon {...props} />;
}
