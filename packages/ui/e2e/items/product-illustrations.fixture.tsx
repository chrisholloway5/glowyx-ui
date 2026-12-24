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
import { createRoot } from "react-dom/client";

const pictures = [
  SecurityIllustration,
  TeamworkIllustration,
  SpeedIllustration,
  InsightsIllustration,
  AutomationIllustration,
  IntegrationsIllustration,
  NotificationsIllustration,
  StorageIllustration,
  GlobalIllustration,
  UpgradeIllustration,
];

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div>
      {pictures.map((Picture, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the list never changes
        <div key={index}>
          <Picture className="as-drawn" size="lg" animated />
          <div style={{ width: 96 }}>
            <Picture className="narrow" size="lg" />
          </div>
        </div>
      ))}
    </div>,
  );
}
