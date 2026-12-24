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

const pictures = [
  [SecurityIllustration, "Security"],
  [TeamworkIllustration, "Teamwork"],
  [SpeedIllustration, "Speed"],
  [InsightsIllustration, "Insights"],
  [AutomationIllustration, "Automation"],
  [IntegrationsIllustration, "Integrations"],
  [NotificationsIllustration, "Notifications"],
  [StorageIllustration, "Storage"],
  [GlobalIllustration, "Global"],
  [UpgradeIllustration, "Upgrade"],
] as const;

export default function ProductIllustrationsBasic() {
  return (
    <div className="flex max-w-4xl flex-wrap justify-center gap-x-4 gap-y-6">
      {pictures.map(([Picture, name]) => (
        <figure key={name} className="flex w-40 max-w-full flex-col items-center gap-2">
          <Picture />
          <figcaption className="text-center text-muted-foreground text-sm">{name}</figcaption>
        </figure>
      ))}
    </div>
  );
}
