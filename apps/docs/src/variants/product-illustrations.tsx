import {
  AutomationIllustration,
  GlobalIllustration,
  InsightsIllustration,
  IntegrationsIllustration,
  NotificationsIllustration,
  SecurityIllustration,
  SpeedIllustration,
  StorageIllustration,
  TeamworkIllustration,
  UpgradeIllustration,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type productIllustrations from "../content/items/product-illustrations.ts";

const pictures = {
  Security: SecurityIllustration,
  Teamwork: TeamworkIllustration,
  Speed: SpeedIllustration,
  Insights: InsightsIllustration,
  Automation: AutomationIllustration,
  Integrations: IntegrationsIllustration,
  Notifications: NotificationsIllustration,
  Storage: StorageIllustration,
  Global: GlobalIllustration,
  Upgrade: UpgradeIllustration,
};

export default function ProductIllustrationsVariant({
  picture,
  ...props
}: CombinationOf<typeof productIllustrations>) {
  const Picture = pictures[picture];
  return <Picture {...props} />;
}
