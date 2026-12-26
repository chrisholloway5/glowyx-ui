import {
  AnimatedBanIcon,
  AnimatedCircleCheckIcon,
  AnimatedCircleXIcon,
  AnimatedFlameIcon,
  AnimatedInfoIcon,
  AnimatedQuestionIcon,
  AnimatedSirenIcon,
  AnimatedWarningIcon,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type animatedAlerts from "../content/items/animated-alerts.ts";

const icons = {
  info: AnimatedInfoIcon,
  warning: AnimatedWarningIcon,
  "circle-check": AnimatedCircleCheckIcon,
  "circle-x": AnimatedCircleXIcon,
  question: AnimatedQuestionIcon,
  ban: AnimatedBanIcon,
  flame: AnimatedFlameIcon,
  siren: AnimatedSirenIcon,
};

export default function AnimatedAlertsVariant({
  icon,
  ...props
}: CombinationOf<typeof animatedAlerts>) {
  const Icon = icons[icon];
  return <Icon {...props} />;
}
